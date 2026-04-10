#!/usr/bin/env node
/**
 * Schema-Nachzug v4: Kontaktanfragen, Gruppenanfragen, Exklusiv_Anfragen,
 * Bewertungen.
 *
 * Aus:
 *  - ZUSATZ_KONTAKT_GRUPPEN_WHATSAPP.md
 *  - ZUSATZ_BEWERTUNGEN.md
 *
 * Idempotent — neu anlegen nur wenn noch nicht vorhanden.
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
  if (!res.ok)
    throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(json)}`)
  return json
}

const CH_DATETIME = {
  dateFormat: { name: 'iso' },
  timeFormat: { name: '24hour' },
  timeZone: 'Europe/Zurich',
}
const CH_DATE = { dateFormat: { name: 'european' } }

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

// ============================================================
// 1. Kontaktanfragen
// ============================================================
console.log('\n=== 1. Kontaktanfragen ===')
await ensureTable(schema, {
  name: 'Kontaktanfragen',
  description:
    'Eingehende Anfragen aus dem öffentlichen Kontaktformular auf /kontakt.',
  fields: [
    {
      name: 'Betreff_Kurz',
      type: 'singleLineText',
      description: 'Primärfeld — automatisch aus Name+Betreff generiert.',
    },
    {
      name: 'Anrede',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Herr', color: 'blueBright' },
          { name: 'Frau', color: 'pinkBright' },
          { name: 'Divers', color: 'grayBright' },
        ],
      },
    },
    { name: 'Vorname', type: 'singleLineText' },
    { name: 'Nachname', type: 'singleLineText' },
    { name: 'Email', type: 'email' },
    { name: 'Telefon', type: 'phoneNumber' },
    {
      name: 'Betreff',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Allgemeine Anfrage', color: 'grayBright' },
          { name: 'Buchungsfrage', color: 'blueBright' },
          { name: 'Gruppen-/Firmenanlass', color: 'purpleBright' },
          { name: 'Technisches Problem', color: 'redBright' },
          { name: 'Presse / Medien', color: 'yellowBright' },
          { name: 'Partnerschaft / Sponsoring', color: 'greenBright' },
          { name: 'Sonstiges', color: 'grayBright' },
        ],
      },
    },
    { name: 'Nachricht', type: 'multilineText' },
    {
      name: 'Status',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'neu', color: 'yellowBright' },
          { name: 'in_bearbeitung', color: 'blueBright' },
          { name: 'beantwortet', color: 'greenBright' },
          { name: 'geschlossen', color: 'grayBright' },
        ],
      },
    },
    { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'BeantwortetAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'Notizen', type: 'multilineText' },
    { name: 'IP', type: 'singleLineText' },
  ],
})

// ============================================================
// 2. Gruppenanfragen
// ============================================================
console.log('\n=== 2. Gruppenanfragen ===')
await ensureTable(schema, {
  name: 'Gruppenanfragen',
  description: 'Anfragen für Gruppen-Buchungen (10+ Personen) aus /gruppen.',
  fields: [
    {
      name: 'Label',
      type: 'singleLineText',
      description: 'Primärfeld — Name + Anlass + Anzahl Personen.',
    },
    { name: 'Vorname', type: 'singleLineText' },
    { name: 'Nachname', type: 'singleLineText' },
    { name: 'Firma', type: 'singleLineText' },
    { name: 'Email', type: 'email' },
    { name: 'Telefon', type: 'phoneNumber' },
    {
      name: 'Anlass',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Firmenanlass / Teambuilding', color: 'blueBright' },
          { name: 'Geburtstag / Jubiläum', color: 'yellowBright' },
          { name: 'Vereinsanlass', color: 'greenBright' },
          { name: 'Junggesellinnenabschied', color: 'pinkBright' },
          { name: 'Sonstiges', color: 'grayBright' },
        ],
      },
    },
    { name: 'StueckPraeferenz', type: 'singleLineText' },
    { name: 'ZeitraumVon', type: 'date', options: CH_DATE },
    { name: 'ZeitraumBis', type: 'date', options: CH_DATE },
    { name: 'AnzahlPersonen', type: 'number', options: { precision: 0 } },
    { name: 'MenuPraeferenzen', type: 'multilineText' },
    { name: 'BesondereWuensche', type: 'multilineText' },
    {
      name: 'Quelle',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Google / Internet', color: 'blueBright' },
          { name: 'Instagram / Facebook', color: 'pinkBright' },
          { name: 'Empfehlung', color: 'greenBright' },
          { name: 'Zeitungsartikel', color: 'yellowBright' },
          { name: 'War bereits Gast', color: 'purpleBright' },
          { name: 'Sonstiges', color: 'grayBright' },
        ],
      },
    },
    {
      name: 'Status',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'neu', color: 'yellowBright' },
          { name: 'in_bearbeitung', color: 'blueBright' },
          { name: 'bestaetigt', color: 'greenBright' },
          { name: 'abgelehnt', color: 'redBright' },
          { name: 'abgeschlossen', color: 'grayBright' },
        ],
      },
    },
    { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'Notizen', type: 'multilineText' },
    { name: 'AdminNotizen', type: 'multilineText' },
  ],
})

// ============================================================
// 3. Exklusiv_Anfragen
// ============================================================
console.log('\n=== 3. Exklusiv_Anfragen ===')
await ensureTable(schema, {
  name: 'Exklusiv_Anfragen',
  description:
    'Anfragen für komplette Exklusiv-Buchung eines Abends (Restaurant nur für die Gruppe). Aus /exklusiv.',
  fields: [
    {
      name: 'Label',
      type: 'singleLineText',
      description: 'Primärfeld — Name + Anlass + Anzahl Gäste.',
    },
    { name: 'Vorname', type: 'singleLineText' },
    { name: 'Nachname', type: 'singleLineText' },
    { name: 'Firma', type: 'singleLineText' },
    { name: 'Email', type: 'email' },
    { name: 'Telefon', type: 'phoneNumber' },
    {
      name: 'Anlass',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Firmenanlass / Teambuilding', color: 'blueBright' },
          { name: 'Geburtstag / Jubiläum', color: 'yellowBright' },
          { name: 'Junggesellinnenabschied', color: 'pinkBright' },
          { name: 'Weihnachtsfeier', color: 'redBright' },
          { name: 'Privat-Event', color: 'purpleBright' },
          { name: 'Sonstiges', color: 'grayBright' },
        ],
      },
    },
    { name: 'StueckPraeferenz', type: 'singleLineText' },
    { name: 'RestaurantPraeferenz', type: 'singleLineText' },
    { name: 'ZeitraumVon', type: 'date', options: CH_DATE },
    { name: 'ZeitraumBis', type: 'date', options: CH_DATE },
    { name: 'AnzahlGaeste', type: 'number', options: { precision: 0 } },
    {
      name: 'Budget',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Unter CHF 2.000', color: 'grayBright' },
          { name: 'CHF 2.000 – 5.000', color: 'blueBright' },
          { name: 'CHF 5.000 – 10.000', color: 'greenBright' },
          { name: 'Über CHF 10.000', color: 'yellowBright' },
          { name: 'Noch nicht definiert', color: 'grayBright' },
        ],
      },
    },
    { name: 'BesondereWuensche', type: 'multilineText' },
    {
      name: 'Quelle',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'Google / Internet', color: 'blueBright' },
          { name: 'Instagram / Facebook', color: 'pinkBright' },
          { name: 'Empfehlung', color: 'greenBright' },
          { name: 'Zeitungsartikel', color: 'yellowBright' },
          { name: 'War bereits Gast', color: 'purpleBright' },
          { name: 'Sonstiges', color: 'grayBright' },
        ],
      },
    },
    {
      name: 'Status',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'neu', color: 'yellowBright' },
          { name: 'in_bearbeitung', color: 'blueBright' },
          { name: 'offerte_gesendet', color: 'purpleBright' },
          { name: 'bestaetigt', color: 'greenBright' },
          { name: 'abgelehnt', color: 'redBright' },
        ],
      },
    },
    { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'AdminNotizen', type: 'multilineText' },
  ],
})

// ============================================================
// 4. Bewertungen
// ============================================================
console.log('\n=== 4. Bewertungen ===')
const eventsTable = schema.byName.get('Events')
const buchungenTable = schema.byName.get('Buchungen')

await ensureTable(schema, {
  name: 'Bewertungen',
  description:
    'Kundenbewertungen aus QR-Code, Reminder-Mail oder Dashboard. Admin moderiert vor Veröffentlichung.',
  fields: [
    { name: 'OeffentlicherName', type: 'singleLineText' },
    {
      name: 'Quelle',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'qr_code', color: 'yellowBright' },
          { name: 'mail', color: 'blueBright' },
          { name: 'dashboard', color: 'greenBright' },
        ],
      },
    },
    { name: 'SterneShow', type: 'number', options: { precision: 0 } },
    { name: 'SterneEssen', type: 'number', options: { precision: 0 } },
    { name: 'SterneService', type: 'number', options: { precision: 0 } },
    { name: 'SterneGesamt', type: 'number', options: { precision: 0 } },
    {
      name: 'DurchschnittSterne',
      type: 'number',
      options: { precision: 2 },
      description:
        'Im Code berechnet aus Show/Essen/Service/Gesamt. Formula-Felder sind per API nicht erstellbar.',
    },
    { name: 'Kommentar', type: 'multilineText' },
    {
      name: 'Weiterempfehlung',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'ja_definitiv', color: 'greenBright' },
          { name: 'eher_ja', color: 'yellowBright' },
          { name: 'eher_nein', color: 'orangeBright' },
          { name: 'nein', color: 'redBright' },
        ],
      },
    },
    {
      name: 'Status',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'neu', color: 'yellowBright' },
          { name: 'genehmigt', color: 'greenBright' },
          { name: 'abgelehnt', color: 'redBright' },
          { name: 'verborgen', color: 'grayBright' },
        ],
      },
    },
    { name: 'VeroeffentlichtAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'IP', type: 'singleLineText' },
    {
      name: 'EventID',
      type: 'multipleRecordLinks',
      options: { linkedTableId: eventsTable.id },
    },
    {
      name: 'BuchungID',
      type: 'multipleRecordLinks',
      options: { linkedTableId: buchungenTable.id },
    },
  ],
})

console.log('\n✅ Schema-v4-Nachzug abgeschlossen')
console.log('\n📋 Neue Tabellen-IDs aus Airtable holen und in lib/airtable/tables.ts eintragen:')
const fresh = await loadSchema()
for (const name of [
  'Kontaktanfragen',
  'Gruppenanfragen',
  'Exklusiv_Anfragen',
  'Bewertungen',
]) {
  const t = fresh.byName.get(name)
  console.log(`  ${name}: '${t?.id}'`)
}
