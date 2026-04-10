#!/usr/bin/env node
/**
 * Schema-Nachzug v2: Integriert die Zusatz-Briefings
 *   - ZUSATZ_STORNO_UMBUCHUNG.md
 *   - ZUSATZ_TICKET_SCANNER.md
 *   - ZUSATZ_KAPAZITAET_WARTELISTE.md
 *
 * Idempotent: neue Tabellen nur wenn nicht vorhanden, neue Felder nur wenn
 * nicht vorhanden, Select-Options werden additiv gemerged.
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
  const byName = new Map(tables.map((t) => [t.name, t]))
  return { tables, byName }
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

/**
 * Fügt neue Optionen zu einem singleSelect/multipleSelects-Feld hinzu.
 *
 * Airtables Metadata API unterstützt KEIN Update von Field-Options (nur
 * name/description). Workaround: via Data API mit `typecast=true` einen
 * Phantom-Record schreiben und sofort wieder löschen — Airtable legt dabei
 * neue Select-Options automatisch an. Erfordert ein Text/Mail/Number-Pflicht-
 * feld als `primary`, das wir nicht blockieren.
 */
async function ensureSelectOptions(schema, tableName, fieldName, newOptions) {
  const table = schema.byName.get(tableName)
  if (!table) throw new Error(`Tabelle ${tableName} fehlt`)
  const field = table.fields.find((f) => f.name === fieldName)
  if (!field) throw new Error(`Feld ${tableName}.${fieldName} fehlt`)
  const existingChoices = field.options?.choices ?? []
  const existingNames = new Set(existingChoices.map((c) => c.name))
  const toAdd = newOptions.filter((o) => !existingNames.has(o.name))
  if (toAdd.length === 0) {
    console.log(`  ○ ${tableName}.${fieldName} — Optionen bereits vorhanden`)
    return
  }

  // Für jede neue Option: throwaway-Record anlegen, danach löschen.
  // multipleSelects erwartet ein Array, singleSelect einen String.
  const isMulti = field.type === 'multipleSelects'
  for (const opt of toAdd) {
    const fields = { [fieldName]: isMulti ? [opt.name] : opt.name }
    let created
    try {
      const res = await api(
        'POST',
        `/v0/${BASE_ID}/${encodeURIComponent(table.id)}?typecast=true`,
        { records: [{ fields }] },
      )
      created = res.records?.[0]
    } catch (err) {
      console.log(`  ⚠ ${tableName}.${fieldName}: Konnte "${opt.name}" nicht via typecast anlegen — manuell im UI anlegen.`)
      console.log(`    Detail: ${err.message.slice(0, 150)}`)
      continue
    }
    if (created) {
      await api('DELETE', `/v0/${BASE_ID}/${encodeURIComponent(table.id)}/${created.id}`)
    }
    console.log(`  ✓ ${tableName}.${fieldName} — Option "${opt.name}" via typecast angelegt`)
  }
}

// ─────────────────────────────────────────────────────────────────────────────

const schema = await loadSchema()

console.log('\n=== 1. Neue Tabelle: Einstellungen (Key-Value Store) ===')
await ensureTable(schema, {
  name: 'Einstellungen',
  description: 'Systemweite Einstellungen als Key-Value. Aus den Storno/Warteliste-Zusätzen.',
  fields: [
    { name: 'Key', type: 'singleLineText' },
    { name: 'Value', type: 'multilineText' },
    { name: 'Beschreibung', type: 'multilineText' },
    { name: 'BearbeitetAm', type: 'dateTime', options: CH_DATETIME },
  ],
})

console.log('\n=== 2. Neue Tabelle: Warteliste ===')
await ensureTable(schema, {
  name: 'Warteliste',
  description: 'Wartelisten-Einträge für ausverkaufte Events. Aus ZUSATZ_KAPAZITAET_WARTELISTE.',
  fields: [
    { name: 'Email', type: 'email' },
    { name: 'Vorname', type: 'singleLineText' },
    { name: 'Nachname', type: 'singleLineText' },
    { name: 'Telefon', type: 'phoneNumber' },
    { name: 'AnzahlTickets', type: 'number', options: { precision: 0 } },
    { name: 'MenuOptionenJSON', type: 'multilineText' },
    { name: 'EingetretenAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'BenachrichtigtAm', type: 'dateTime', options: CH_DATETIME },
    {
      name: 'Status',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'wartend', color: 'yellowBright' },
          { name: 'benachrichtigt', color: 'blueBright' },
          { name: 'gebucht', color: 'greenBright' },
          { name: 'abgelaufen', color: 'grayBright' },
        ],
      },
    },
  ],
})

// Nach Anlage: Reload, damit die Link-Felder an die neuen Tabellen angehängt
// werden können (Warteliste → Events).
const refreshed = await loadSchema()
schema.byName = refreshed.byName
schema.tables = refreshed.tables

const eventsTable = schema.byName.get('Events')
await ensureFields(schema, 'Warteliste', [
  {
    name: 'Event',
    type: 'multipleRecordLinks',
    options: { linkedTableId: eventsTable.id },
  },
])

console.log('\n=== 3. Users — Rolle "scanner" hinzufügen ===')
await ensureSelectOptions(schema, 'Users', 'Rollen', [
  { name: 'scanner', color: 'cyanBright' },
])

console.log('\n=== 4. Events — Kapazität + neue Status-Optionen ===')
await ensureFields(schema, 'Events', [
  {
    name: 'MindestBelegung',
    type: 'number',
    options: { precision: 0 },
    description: 'Minimum Tickets damit Event stattfindet',
  },
  {
    name: 'VerkaufteTickets',
    type: 'number',
    options: { precision: 0 },
    description: 'Automatisch via Rollup über Buchungen gepflegt',
  },
])
await ensureSelectOptions(schema, 'Events', 'Status', [
  { name: 'mindestbelegung_gefaehrdet', color: 'yellowBright' },
  { name: 'entwurf', color: 'grayBright' },
  { name: 'abgeschlossen', color: 'blueBright' },
])

console.log('\n=== 5. Buchungen — Storno- und Umbuchungs-Felder ===')
await ensureFields(schema, 'Buchungen', [
  { name: 'StornoGrund', type: 'multilineText' },
  {
    name: 'UmgebuchtAm',
    type: 'dateTime',
    options: CH_DATETIME,
  },
  {
    name: 'StornoTyp',
    type: 'singleSelect',
    options: {
      choices: [
        { name: 'gutschein', color: 'greenBright' },
        { name: 'rueckerstattet', color: 'blueBright' },
      ],
    },
  },
  { name: 'RueckerstattungBetrag', type: 'currency', options: { precision: 2, symbol: 'CHF ' } },
  { name: 'StripeRefundID', type: 'singleLineText' },
])

// UmgebuchtVonEventID als Self-Link auf Events
const eventsT = schema.byName.get('Events')
await ensureFields(schema, 'Buchungen', [
  {
    name: 'UmgebuchtVonEvent',
    type: 'multipleRecordLinks',
    options: { linkedTableId: eventsT.id },
    description: 'Verweis auf den ursprünglichen Event bei Umbuchung',
  },
])

console.log('\n=== 6. Tickets — Entwertungs-Felder ===')
await ensureFields(schema, 'Tickets', [
  {
    name: 'EntwertetAm',
    type: 'dateTime',
    options: CH_DATETIME,
    description: 'Zeitpunkt der Entwertung am Einlass',
  },
])
// EntwertetVon als Link auf Users (Scanner-Account)
const usersT = schema.byName.get('Users')
await ensureFields(schema, 'Tickets', [
  {
    name: 'EntwertetVon',
    type: 'multipleRecordLinks',
    options: { linkedTableId: usersT.id },
    description: 'Scanner-User der das Ticket entwertet hat',
  },
])
// Status-Option "entwertet" ergänzen
await ensureSelectOptions(schema, 'Tickets', 'Status', [
  { name: 'Entwertet', color: 'blueBright' },
])

console.log('\n=== 7. Gutscheine — Typ-Feld für Storno-Gutscheine ===')
await ensureFields(schema, 'Gutscheine', [
  {
    name: 'Typ',
    type: 'singleSelect',
    options: {
      choices: [
        { name: 'verkauft', color: 'greenBright' },
        { name: 'storno_gutschein', color: 'yellowBright' },
        { name: 'event_abgesagt', color: 'redBright' },
      ],
    },
  },
])

console.log('\n✅ Schema-v2-Nachzug abgeschlossen')
