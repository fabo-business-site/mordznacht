#!/usr/bin/env node
/**
 * Schema-Nachzug v3: Newsletter + Import-History
 * Aus ZUSATZ_NEWSLETTER.md.
 *
 * Idempotent: neue Tabelle nur wenn nicht vorhanden, neue Felder nur wenn
 * nicht vorhanden. Select-Optionen auf existierenden Feldern werden weiter
 * per manuellem UI-Schritt nachgetragen (Airtable-API-Limit).
 */

import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envText = readFileSync(resolve(__dirname, '..', '.env.local'), 'utf8')
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}

const API_KEY = process.env.AIRTABLE_API_KEY
const BASE_ID = process.env.AIRTABLE_BASE_ID

async function api(method, path, body) {
  const res = await fetch(`https://api.airtable.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(json)}`)
  return json
}

const CH_DATETIME = {
  dateFormat: { name: 'iso' },
  timeFormat: { name: '24hour' },
  timeZone: 'Europe/Zurich',
}

async function loadSchema() {
  const { tables } = await api('GET', `/v0/meta/bases/${BASE_ID}/tables`)
  return { tables, byName: new Map(tables.map((t) => [t.name, t])) }
}

async function ensureTable(schema, spec) {
  const existing = schema.byName.get(spec.name)
  if (existing) {
    console.log(`  ○ Tabelle "${spec.name}" existiert`)
    return existing
  }
  const created = await api('POST', `/v0/meta/bases/${BASE_ID}/tables`, spec)
  console.log(`  ✓ Tabelle "${spec.name}" angelegt`)
  schema.byName.set(created.name, created)
  return created
}

async function ensureFields(schema, tableName, newFields) {
  const table = schema.byName.get(tableName)
  if (!table) throw new Error(`Tabelle ${tableName} fehlt`)
  const existing = new Set(table.fields.map((f) => f.name))
  for (const field of newFields) {
    if (existing.has(field.name)) continue
    const created = await api(
      'POST',
      `/v0/meta/bases/${BASE_ID}/tables/${table.id}/fields`,
      field,
    )
    table.fields.push(created)
    console.log(`    + ${tableName}.${field.name} (${field.type})`)
  }
}

const schema = await loadSchema()

console.log('\n=== 1. Neue Tabelle: Newsletter_Imports ===')
await ensureTable(schema, {
  name: 'Newsletter_Imports',
  description: 'Import-Historie für die Newsletter-Tabelle. Aus ZUSATZ_NEWSLETTER.md.',
  fields: [
    { name: 'Dateiname', type: 'singleLineText' },
    { name: 'AnzahlImportiert', type: 'number', options: { precision: 0 } },
    { name: 'AnzahlDuplikate', type: 'number', options: { precision: 0 } },
    { name: 'AnzahlUngueltig', type: 'number', options: { precision: 0 } },
    { name: 'Quelle', type: 'singleLineText' },
    {
      name: 'OptInMethode',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'flyer', color: 'yellowBright' },
          { name: 'website', color: 'blueBright' },
          { name: 'manuell', color: 'grayBright' },
          { name: 'ticket-kaeufer', color: 'greenBright' },
          { name: 'import-alt', color: 'purpleBright' },
        ],
      },
    },
    { name: 'OptInDatum', type: 'date', options: { dateFormat: { name: 'european' } } },
    { name: 'ImportiertAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'Notizen', type: 'multilineText' },
  ],
})

// Reload für Link-Felder
const refreshed = await loadSchema()
schema.byName = refreshed.byName
schema.tables = refreshed.tables

console.log('\n=== 2. Newsletter-Tabelle erweitern ===')
await ensureFields(schema, 'Newsletter', [
  { name: 'OptInMethode', type: 'singleSelect', options: {
    choices: [
      { name: 'flyer', color: 'yellowBright' },
      { name: 'website', color: 'blueBright' },
      { name: 'manuell', color: 'grayBright' },
      { name: 'ticket-kaeufer', color: 'greenBright' },
      { name: 'import-alt', color: 'purpleBright' },
    ],
  }},
  { name: 'MailchimpStatus', type: 'singleSelect', options: {
    choices: [
      { name: 'subscribed', color: 'greenBright' },
      { name: 'unsubscribed', color: 'grayBright' },
      { name: 'cleaned', color: 'yellowBright' },
      { name: 'pending', color: 'blueBright' },
    ],
  }},
  { name: 'MailchimpTag', type: 'singleLineText' },
  { name: 'Telefon', type: 'phoneNumber' },
  { name: 'Notizen', type: 'multilineText' },
])

// ImportID-Link auf Newsletter_Imports
const importsTable = schema.byName.get('Newsletter_Imports')
await ensureFields(schema, 'Newsletter', [
  {
    name: 'Import',
    type: 'multipleRecordLinks',
    options: { linkedTableId: importsTable.id },
    description: 'Quell-Import aus Newsletter_Imports (für History)',
  },
])

// ErstellerLink auf Users
const usersTable = schema.byName.get('Users')
await ensureFields(schema, 'Newsletter_Imports', [
  {
    name: 'ImportiertVon',
    type: 'multipleRecordLinks',
    options: { linkedTableId: usersTable.id },
  },
])

console.log('\n✅ Schema-v3-Newsletter-Nachzug abgeschlossen')
console.log('\n⚠  Manueller UI-Schritt: Users.Rollen += "newsletter_manager"')
