#!/usr/bin/env node
/**
 * Seed-Defaults für die Einstellungen-Tabelle (Key-Value).
 * Idempotent: findet vorhandene Keys per Filter und überspringt sie.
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

const DEFAULTS = [
  // ── Storno / Umbuchung
  { Key: 'storno_frist_stunden', Value: '72', Beschreibung: 'Wie viele Stunden vor Event-Beginn ist Storno möglich' },
  { Key: 'umbuchung_frist_stunden', Value: '72', Beschreibung: 'Wie viele Stunden vor Event-Beginn ist Umbuchung möglich' },
  { Key: 'bearbeitungsgebuehr', Value: '5.00', Beschreibung: 'Fixe Gebühr pro Storno bei Geld-zurück (CHF)' },
  { Key: 'stripe_gebuehr_abziehen', Value: 'true', Beschreibung: 'Stripe-Transaktionsgebühr vom Rückerstattungsbetrag abziehen' },
  { Key: 'gutschein_option_aktiv', Value: 'true', Beschreibung: 'Kunde kann bei Storno Gutschein statt Geld wählen' },
  { Key: 'geldrueck_option_aktiv', Value: 'true', Beschreibung: 'Kunde kann bei Storno Rückerstattung wählen' },

  // ── Mindestbelegung / Warteliste
  { Key: 'mindestbelegung_warnschwelle_tage', Value: '14', Beschreibung: 'Ab wie vielen Tagen vor Event wird „Minimum nicht erreicht" markiert' },
  { Key: 'warteliste_frist_stunden', Value: '24', Beschreibung: 'Frist, die ein Wartelisten-Eintrag zum Buchen hat sobald ein Platz frei wird' },
  { Key: 'warteliste_knapp_schwelle', Value: '5', Beschreibung: 'Ab wie vielen freien Plätzen wird „Nur noch X Plätze!" angezeigt' },

  // ── Ticket-Scanner (Admin-Einstellungen)
  { Key: 'scanner_ton_aktiv', Value: 'true', Beschreibung: 'Akustisches Feedback beim Scannen (grün/rot Ton)' },
  { Key: 'scanner_vibration_aktiv', Value: 'true', Beschreibung: 'Haptisches Feedback beim Scannen (Mobile)' },
  { Key: 'scanner_auto_weiter_sekunden', Value: '3', Beschreibung: 'Nach Scan: Sekunden bis Auto-Reset auf Kamera-View' },
]

async function seedEinstellungen() {
  const { records } = await api('GET', `/v0/${BASE_ID}/Einstellungen?fields[]=Key`)
  const existing = new Set(records.map((r) => r.fields.Key).filter(Boolean))
  const toAdd = DEFAULTS.filter((d) => !existing.has(d.Key))
  if (toAdd.length === 0) {
    console.log('○ Einstellungen: alle Defaults vorhanden')
    return
  }
  for (let i = 0; i < toAdd.length; i += 10) {
    const batch = toAdd.slice(i, i + 10)
    await api('POST', `/v0/${BASE_ID}/Einstellungen`, {
      records: batch.map((fields) => ({ fields })),
    })
  }
  console.log(`✓ Einstellungen: ${toAdd.length} Defaults angelegt`)
  for (const d of toAdd) console.log(`  - ${d.Key} = ${d.Value}`)
}

try {
  await seedEinstellungen()
} catch (err) {
  console.error('✗', err.message)
  process.exit(1)
}
