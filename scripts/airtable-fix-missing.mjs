#!/usr/bin/env node
/**
 * Nachzügler-Skript: Legt die beiden Tabellen an, die im Haupt-Setup-Lauf
 * gescheitert sind (Primary-Field darf in Airtable kein Single Select sein).
 * Fügt danach die nötigen Link-Felder hinzu.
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

const schema = await api('GET', `/v0/meta/bases/${BASE_ID}/tables`)
const byName = new Map(schema.tables.map((t) => [t.name, t]))

// Proben_Bestaetigung — Primary als Text (Label)
if (!byName.has('Proben_Bestaetigung')) {
  const t = await api('POST', `/v0/meta/bases/${BASE_ID}/tables`, {
    name: 'Proben_Bestaetigung',
    description: 'Zusagen/Absagen zu Proben pro Schauspieler. Brief Abschnitt 5.',
    fields: [
      { name: 'Label', type: 'singleLineText', description: 'z.B. "Probe X — Max Muster"' },
      {
        name: 'Status',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'dabei', color: 'greenBright' },
            { name: 'verhindert', color: 'redBright' },
          ],
        },
      },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  })
  console.log(`✓ Proben_Bestaetigung angelegt (${t.id})`)
  byName.set(t.name, t)
} else {
  console.log('○ Proben_Bestaetigung existiert')
}

// Rechtliche_Texte — Primary als Text (Key, aber als Freifeld)
if (!byName.has('Rechtliche_Texte')) {
  const t = await api('POST', `/v0/meta/bases/${BASE_ID}/tables`, {
    name: 'Rechtliche_Texte',
    description: 'Impressum, Datenschutz, AGB, Stornierung. CMS-Zusatz.',
    fields: [
      { name: 'Key', type: 'singleLineText', description: 'impressum / datenschutz / agb / stornierung' },
      { name: 'Inhalt', type: 'richText' },
      { name: 'BearbeitetAm', type: 'dateTime', options: CH_DATETIME },
    ],
  })
  console.log(`✓ Rechtliche_Texte angelegt (${t.id})`)
  byName.set(t.name, t)
} else {
  console.log('○ Rechtliche_Texte existiert')
}

// Link-Felder nachziehen (jetzt wo beide Tabellen existieren)
const fresh = await api('GET', `/v0/meta/bases/${BASE_ID}/tables`)
const tmap = new Map(fresh.tables.map((t) => [t.name, t]))

async function addLink(sourceName, name, targetName) {
  const src = tmap.get(sourceName)
  const tgt = tmap.get(targetName)
  if (!src || !tgt) return console.log(`  ⚠ ${sourceName}.${name} → ${targetName} (eines fehlt)`)
  if (src.fields.some((f) => f.name === name)) {
    console.log(`  ○ ${sourceName}.${name} existiert`)
    return
  }
  await api('POST', `/v0/meta/bases/${BASE_ID}/tables/${src.id}/fields`, {
    name,
    type: 'multipleRecordLinks',
    options: { linkedTableId: tgt.id },
  })
  console.log(`  ✓ Link ${sourceName}.${name} → ${targetName}`)
}

await addLink('Proben_Bestaetigung', 'Probe', 'Proben')
await addLink('Proben_Bestaetigung', 'Schauspieler', 'Schauspieler')
await addLink('Rechtliche_Texte', 'BearbeitetVon', 'Users')

console.log('\n✅ Fix abgeschlossen')
