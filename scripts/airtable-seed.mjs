#!/usr/bin/env node
/**
 * Seed-Skript: Legt initiale Datensätze an, die aus dem Brief / Zusatz
 * hervorgehen (CH-MwSt-Kategorien, Brief-Content für Restaurants, Stücke,
 * Sponsoren, Showtimes).
 *
 * Idempotent: Records werden nur angelegt wenn die Tabelle noch leer ist.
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

async function countRecords(table) {
  const data = await api('GET', `/v0/${BASE_ID}/${encodeURIComponent(table)}?maxRecords=1`)
  return data.records.length
}

async function seedIfEmpty(table, records) {
  const existing = await countRecords(table)
  if (existing > 0) {
    console.log(`○ ${table}: bereits ${existing}+ Records — skip`)
    return
  }
  // Airtable-Batch-Limit: 10 pro Request
  for (let i = 0; i < records.length; i += 10) {
    const batch = records.slice(i, i + 10)
    await api('POST', `/v0/${BASE_ID}/${encodeURIComponent(table)}`, {
      records: batch.map((fields) => ({ fields })),
    })
  }
  console.log(`✓ ${table}: ${records.length} Records angelegt`)
}

// CH-MwSt-Sätze aus Brief Abschnitt 4
const MWST_STANDARD = 0.081
const MWST_REDUZIERT = 0.026
const MWST_BEHERBERGUNG = 0.038

// Ausgaben-Kategorien aus Brief Abschnitt 4
await seedIfEmpty('Ausgaben_Kategorien', [
  { Name: 'Kostüme', MwStSatzStandard: MWST_STANDARD, Farbe: '#C9A84C', Aktiv: true },
  { Name: 'Requisiten', MwStSatzStandard: MWST_STANDARD, Farbe: '#8B1A1A', Aktiv: true },
  { Name: 'Marketing', MwStSatzStandard: MWST_STANDARD, Farbe: '#4a6fa5', Aktiv: true },
  { Name: 'Raummiete', MwStSatzStandard: MWST_STANDARD, Farbe: '#6b7280', Aktiv: true },
  { Name: 'Technik', MwStSatzStandard: MWST_STANDARD, Farbe: '#059669', Aktiv: true },
  { Name: 'Honorare', MwStSatzStandard: 0, Farbe: '#7c3aed', Aktiv: true },
  { Name: 'Versicherung', MwStSatzStandard: 0, Farbe: '#dc2626', Aktiv: true },
  { Name: 'Beherbergung', MwStSatzStandard: MWST_BEHERBERGUNG, Farbe: '#0891b2', Aktiv: true },
  { Name: 'Verpflegung', MwStSatzStandard: MWST_REDUZIERT, Farbe: '#16a34a', Aktiv: true },
  { Name: 'Reisekosten', MwStSatzStandard: MWST_STANDARD, Farbe: '#ea580c', Aktiv: true },
  { Name: 'Bürobedarf', MwStSatzStandard: MWST_STANDARD, Farbe: '#64748b', Aktiv: true },
  { Name: 'Sonstiges', MwStSatzStandard: MWST_STANDARD, Farbe: '#737373', Aktiv: true },
])

// Stücke aus Brief Abschnitt 11
await seedIfEmpty('Stuecke', [
  {
    Titel: 'Alphütte des Wahnsinns – Krank wie deine Geheimnisse',
    Slug: 'alphuette-des-wahnsinns',
    Status: 'Aktiv',
  },
  {
    Titel: 'Von blindem Adel und scharfen Zungen – Ein Zug ins Verderben',
    Slug: 'von-blindem-adel-und-scharfen-zungen',
    Status: 'Aktiv',
  },
  {
    Titel: 'Wer zu viel Nascht, den bestraft…',
    Slug: 'wer-zu-viel-nascht',
    Status: 'Aktiv',
  },
  {
    Titel: 'Mord auf dem Kreuzfahrtschiff',
    Slug: 'mord-auf-dem-kreuzfahrtschiff',
    Status: 'Aktiv',
  },
  {
    Titel: 'Die Saga der roten Hexen und schwarzen Magiern',
    Slug: 'die-saga-der-roten-hexen-und-schwarzen-magiern',
    Status: 'Aktiv',
  },
  {
    Titel: 'In der Drogerie Seifenblase',
    Slug: 'in-der-drogerie-seifenblase',
    Status: 'Aktiv',
  },
])

// Restaurants aus Brief Abschnitt 11 — Adressen nicht bekannt, bleiben leer
await seedIfEmpty('Restaurants', [
  { Name: 'Berwerk', Aktiv: true },
  { Name: 'Berggasthaus Staubern', Aktiv: true },
  { Name: 'Rössle', Aktiv: true },
  { Name: 'Steiniger Tisch', Aktiv: true },
  { Name: 'Landgasthof', Aktiv: true },
])

// Sponsoren aus Brief Abschnitt 11
await seedIfEmpty('Sponsoren', [
  { Name: 'Alpin Royal', Aktiv: true },
])

// Schauspieler-Ensemble aus Brief Abschnitt 11 (ohne User-Verknüpfung — kommt
// sobald die User sich registrieren / eingeladen werden)
await seedIfEmpty('Schauspieler', [
  { Vorname: 'Sarina Santana', Nachname: 'Rhyner', Aktiv: true },
  { Vorname: 'Daniel', Nachname: 'Kretz', Aktiv: true },
  { Vorname: 'Noreen', Nachname: 'Seebach', Aktiv: true },
  { Vorname: 'Anita', Nachname: 'Rhyner', Aktiv: true },
  { Vorname: 'Nils', Nachname: 'Paskarbies', Aktiv: true },
])

// Startseiten-Texte als Key-Value (aus Brief + CMS-Zusatz)
await seedIfEmpty('Seiteninhalt', [
  {
    Key: 'startseite_hero_eyebrow',
    Value: 'Krimidinner-Theater',
  },
  {
    Key: 'startseite_hero_titel',
    Value: "Mord'Z'Nacht",
  },
  {
    Key: 'startseite_hero_untertitel',
    Value:
      'Ein Abend voller Spannung, Genuss und Mysterium. Live-Theater und Drei-Gang-Dinner in ausgewählten Restaurants der Ostschweiz, in Liechtenstein und im Rheintal.',
  },
  { Key: 'startseite_hero_button_primary_text', Value: 'Tickets sichern' },
  { Key: 'startseite_hero_button_primary_link', Value: '/tickets' },
  { Key: 'startseite_hero_button_secondary_text', Value: 'Stücke entdecken' },
  { Key: 'startseite_hero_button_secondary_link', Value: '/stuecke' },
  { Key: 'startseite_intro_eyebrow', Value: 'Der Abend' },
  { Key: 'startseite_intro_titel', Value: 'Dinner. Drama. Ein Mordfall.' },
  {
    Key: 'startseite_intro_text',
    Value:
      'Zwischen den Gängen entspinnt sich ein Theaterstück, an dessen Ende ein Mord aufgeklärt werden will. Unsere Ensemble-Mitglieder spielen direkt an Ihrem Tisch — Sie sind nicht nur Zuschauer, sondern Teil des Abends.',
  },
  { Key: 'startseite_einlass', Value: '18:30 Uhr' },
  { Key: 'startseite_einlass_note', Value: 'Empfang mit Apéro' },
  { Key: 'startseite_beginn', Value: '19:00 Uhr' },
  { Key: 'startseite_beginn_note', Value: 'Das Stück hebt an' },
  { Key: 'startseite_dauer', Value: 'ca. 4 Stunden' },
  { Key: 'startseite_dauer_note', Value: 'Drei Gänge, drei Akte' },
])

// FAQ Starter-Einträge
await seedIfEmpty('FAQ', [
  {
    Frage: 'Wann beginnt der Abend?',
    Antwort:
      '<p>Einlass ist jeweils um 18:30 Uhr, das Stück beginnt um 19:00 Uhr. Planen Sie insgesamt etwa 4 Stunden ein.</p>',
    Reihenfolge: 1,
    Aktiv: true,
  },
  {
    Frage: 'Ist das Menü in den Tickets enthalten?',
    Antwort:
      '<p>Ja. Der Ticketpreis umfasst das Drei-Gang-Menü und die komplette Theater-Aufführung. Getränke werden separat verrechnet.</p>',
    Reihenfolge: 2,
    Aktiv: true,
  },
  {
    Frage: 'Kann ich mein Menü wählen?',
    Antwort:
      '<p>Ja. Im Checkout können Sie pro Ticket zwischen Normal, Vegetarisch und Vegan wählen und Allergien oder Unverträglichkeiten mitteilen. Wir geben diese Informationen direkt an das Restaurant weiter.</p>',
    Reihenfolge: 3,
    Aktiv: true,
  },
  {
    Frage: 'Welche Zahlungsarten gibt es?',
    Antwort:
      '<p>Sie können mit Kreditkarte (über Stripe) oder per Banküberweisung an die LLB Bank bezahlen. Bei Überweisung wird Ihr Ticket nach Zahlungseingang versendet.</p>',
    Reihenfolge: 4,
    Aktiv: true,
  },
  {
    Frage: 'Kann ich mein Ticket stornieren oder umbuchen?',
    Antwort:
      '<p>Stornierungen und Umbuchungen sind bis zur jeweiligen Stornofrist möglich. Details dazu finden Sie in unseren AGB.</p>',
    Reihenfolge: 5,
    Aktiv: true,
  },
])

// Leere Rechtliche-Texte-Einträge als Platzhalter
await seedIfEmpty('Rechtliche_Texte', [
  {
    Key: 'impressum',
    Inhalt:
      "<p><strong>Platzhalter — bitte durch rechtlich geprüften Text ersetzen.</strong></p>",
  },
  {
    Key: 'datenschutz',
    Inhalt:
      "<p><strong>Platzhalter — bitte durch rechtlich geprüften Text ersetzen.</strong></p>",
  },
  {
    Key: 'agb',
    Inhalt:
      "<p><strong>Platzhalter — bitte durch rechtlich geprüften Text ersetzen.</strong></p>",
  },
  {
    Key: 'stornierung',
    Inhalt:
      "<p><strong>Platzhalter — bitte durch rechtlich geprüften Text ersetzen.</strong></p>",
  },
])

console.log('\n✅ Seed abgeschlossen')
