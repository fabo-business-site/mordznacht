#!/usr/bin/env node
/**
 * Schema-Setup-Skript für die Mord'Z'Nacht Airtable-Base.
 *
 * Wird einmalig (oder mehrmals idempotent) ausgeführt um alle Tabellen aus
 * Brief Abschnitt 5 + den drei Zusatz-Briefings anzulegen.
 *
 * Idempotent: Prüft vor jeder Tabellen-Erstellung ob sie schon existiert
 * (per Namen-Match). Wenn ja, überspringt sie die Anlage. Felder werden
 * ebenfalls nur hinzugefügt wenn sie noch nicht existieren.
 *
 * Usage:
 *   node scripts/airtable-setup.mjs
 *
 * Env:
 *   AIRTABLE_API_KEY
 *   AIRTABLE_BASE_ID
 */

import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Lade .env.local manuell (kein dotenv dep)
const envPath = resolve(__dirname, '..', '.env.local')
const envText = readFileSync(envPath, 'utf8')
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}

const API_KEY = process.env.AIRTABLE_API_KEY
const BASE_ID = process.env.AIRTABLE_BASE_ID
if (!API_KEY || !BASE_ID) {
  console.error('✗ AIRTABLE_API_KEY oder AIRTABLE_BASE_ID fehlt in .env.local')
  process.exit(1)
}

const META_URL = `https://api.airtable.com/v0/meta/bases/${BASE_ID}/tables`

async function api(method, path, body) {
  const url = path.startsWith('http') ? path : `https://api.airtable.com${path}`
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  if (!res.ok) {
    const err = new Error(
      `${method} ${path} → ${res.status}: ${JSON.stringify(json)}`,
    )
    err.status = res.status
    err.body = json
    throw err
  }
  return json
}

/**
 * Holt die aktuelle Schema-Definition und baut einen Lookup auf.
 */
async function loadSchema() {
  const data = await api('GET', `/v0/meta/bases/${BASE_ID}/tables`)
  const byName = new Map()
  for (const t of data.tables) {
    byName.set(t.name, t)
  }
  return { tables: data.tables, byName }
}

/**
 * Legt eine Tabelle an wenn sie nicht existiert. Gibt die Tabelle zurück.
 */
async function ensureTable(schema, spec) {
  const existing = schema.byName.get(spec.name)
  if (existing) {
    console.log(`  ○ Tabelle "${spec.name}" existiert (${existing.id})`)
    return existing
  }
  const created = await api('POST', `/v0/meta/bases/${BASE_ID}/tables`, spec)
  console.log(`  ✓ Tabelle "${spec.name}" angelegt (${created.id})`)
  schema.byName.set(created.name, created)
  schema.tables.push(created)
  return created
}

/**
 * Fügt Felder zu einer existierenden Tabelle hinzu, die es dort noch nicht
 * gibt (nach Namen). Bestehende Felder werden nicht angefasst.
 */
async function ensureFields(schema, tableName, newFields) {
  const table = schema.byName.get(tableName)
  if (!table) {
    throw new Error(`Tabelle "${tableName}" nicht gefunden`)
  }
  const existingNames = new Set(table.fields.map((f) => f.name))
  let added = 0
  for (const field of newFields) {
    if (existingNames.has(field.name)) continue
    const created = await api(
      'POST',
      `/v0/meta/bases/${BASE_ID}/tables/${table.id}/fields`,
      field,
    )
    table.fields.push(created)
    existingNames.add(created.name)
    added++
    console.log(`    + ${field.name} (${field.type})`)
  }
  if (added === 0) {
    console.log(`  ○ "${tableName}" — keine neuen Felder`)
  } else {
    console.log(`  ✓ "${tableName}" — ${added} Felder ergänzt`)
  }
}

/**
 * Benennt eine Tabelle um (z.B. Kunden → Kunden_legacy).
 */
async function renameTable(schema, oldName, newName) {
  const table = schema.byName.get(oldName)
  if (!table) {
    console.log(`  ○ Tabelle "${oldName}" nicht gefunden — skip rename`)
    return
  }
  if (table.name === newName) {
    console.log(`  ○ Tabelle bereits "${newName}"`)
    return
  }
  await api('PATCH', `/v0/meta/bases/${BASE_ID}/tables/${table.id}`, {
    name: newName,
  })
  schema.byName.delete(oldName)
  table.name = newName
  schema.byName.set(newName, table)
  console.log(`  ✓ Tabelle "${oldName}" → "${newName}"`)
}

const CH_DATE = {
  dateFormat: { name: 'european' },
}
const CH_DATETIME = {
  dateFormat: { name: 'iso' },
  timeFormat: { name: '24hour' },
  timeZone: 'Europe/Zurich',
}

// Definitionen der neuen Tabellen. Jede Tabelle bekommt eine Primary-Field
// (erstes Element in fields) + weitere Felder. Spätere Link-Felder werden
// nach Tabellenanlage nachgezogen, weil sie die Ziel-Tabellen-IDs brauchen.

const TABLE_SPECS = {
  Stuecke: {
    name: 'Stuecke',
    description: 'Theaterstücke im Repertoire. Brief Abschnitt 5 + CMS-Zusatz.',
    fields: [
      { name: 'Titel', type: 'singleLineText' },
      { name: 'Slug', type: 'singleLineText' },
      { name: 'Kurzbeschreibung', type: 'multilineText' },
      { name: 'Beschreibung', type: 'richText' },
      { name: 'BildURL', type: 'url' },
      { name: 'GalerieBilder', type: 'multipleAttachments' },
      {
        name: 'Status',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'Aktiv', color: 'greenBright' },
            { name: 'Archiv', color: 'grayBright' },
          ],
        },
      },
      { name: 'SeoTitel', type: 'singleLineText' },
      { name: 'SeoBeschreibung', type: 'singleLineText' },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Rollen_im_Stueck: {
    name: 'Rollen_im_Stueck',
    description: 'Rollen pro Stück (Casting-Grundlage). Brief Abschnitt 5.',
    fields: [
      { name: 'RollenName', type: 'singleLineText' },
      { name: 'Beschreibung', type: 'multilineText' },
      // StueckID wird als Link-Feld später hinzugefügt
    ],
  },

  Restaurants: {
    name: 'Restaurants',
    description: 'Partner-Restaurants. Brief Abschnitt 5 + 11.',
    fields: [
      { name: 'Name', type: 'singleLineText' },
      { name: 'LogoURL', type: 'url' },
      { name: 'Adresse', type: 'singleLineText' },
      { name: 'PLZ', type: 'singleLineText' },
      { name: 'Ort', type: 'singleLineText' },
      { name: 'Website', type: 'url' },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  Sponsoren: {
    name: 'Sponsoren',
    description: 'Sponsoren. Brief Abschnitt 5 + 11.',
    fields: [
      { name: 'Name', type: 'singleLineText' },
      { name: 'LogoURL', type: 'url' },
      { name: 'Website', type: 'url' },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  Schauspieler: {
    name: 'Schauspieler',
    description: 'Ensemble-Mitglieder mit öffentlichem Profil + interne Daten. Brief Abschnitt 5.',
    fields: [
      { name: 'Vorname', type: 'singleLineText' },
      { name: 'Nachname', type: 'singleLineText' },
      { name: 'ProfilbildURL', type: 'url' },
      { name: 'Bio', type: 'multilineText', description: 'Öffentlich, max 300 Zeichen' },
      { name: 'RollenBeschreibung', type: 'multilineText', description: 'Öffentlich, max 200 Zeichen' },
      { name: 'Telefon', type: 'phoneNumber' },
      { name: 'Notizen', type: 'multilineText', description: 'Nur intern' },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
      // UserID Link-Feld später
    ],
  },

  Verfuegbarkeits_Umfragen: {
    name: 'Verfuegbarkeits_Umfragen',
    description: 'Verfügbarkeits-Umfragen für Schauspieler. Brief Abschnitt 5.',
    fields: [
      { name: 'Titel', type: 'singleLineText' },
      { name: 'DatenJSON', type: 'multilineText', description: 'JSON-Array mit Terminen' },
      {
        name: 'Status',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'offen', color: 'greenBright' },
            { name: 'geschlossen', color: 'grayBright' },
          ],
        },
      },
      { name: 'Deadline', type: 'date', options: CH_DATE },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Verfuegbarkeits_Antworten: {
    name: 'Verfuegbarkeits_Antworten',
    description: 'Antworten auf Verfügbarkeits-Umfragen. Brief Abschnitt 5.',
    fields: [
      { name: 'Datum', type: 'date', options: CH_DATE },
      {
        name: 'Verfuegbar',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Proben: {
    name: 'Proben',
    description: 'Proben-Termine. Brief Abschnitt 5.',
    fields: [
      { name: 'Titel', type: 'singleLineText' },
      { name: 'Datum', type: 'date', options: CH_DATE },
      { name: 'Uhrzeit', type: 'singleLineText' },
      { name: 'Ort', type: 'singleLineText' },
      { name: 'Notizen', type: 'multilineText' },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Proben_Dokumente: {
    name: 'Proben_Dokumente',
    description: 'Dokumente zu Proben (Skripte, Regieanweisungen etc.). Brief Abschnitt 5.',
    fields: [
      { name: 'Name', type: 'singleLineText' },
      { name: 'DateiURL', type: 'url' },
      { name: 'DateiTyp', type: 'singleLineText' },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Proben_Bestaetigung: {
    name: 'Proben_Bestaetigung',
    description: 'Zusagen/Absagen zu Proben pro Schauspieler. Brief Abschnitt 5.',
    fields: [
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
  },

  Event_Besetzung: {
    name: 'Event_Besetzung',
    description: 'Rollen-Zuweisung pro Event (Casting). Brief Abschnitt 5.',
    fields: [
      { name: 'Label', type: 'singleLineText', description: 'z.B. "Event X — Detektiv"' },
      { name: 'Notizen', type: 'multilineText' },
    ],
  },

  Einnahmen: {
    name: 'Einnahmen',
    description: 'Einnahmen (automatisch aus Buchungen + manuell). Brief Abschnitt 5.',
    fields: [
      { name: 'Titel', type: 'singleLineText' },
      {
        name: 'Betrag',
        type: 'currency',
        options: { precision: 2, symbol: 'CHF ' },
      },
      {
        name: 'MwStSatz',
        type: 'percent',
        options: { precision: 1 },
      },
      {
        name: 'MwStBetrag',
        type: 'currency',
        options: { precision: 2, symbol: 'CHF ' },
      },
      {
        name: 'Kategorie',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'Ticketverkauf', color: 'greenBright' },
            { name: 'Gutscheinverkauf', color: 'cyanBright' },
            { name: 'Sonstiges', color: 'grayBright' },
          ],
        },
      },
      { name: 'Datum', type: 'date', options: CH_DATE },
      { name: 'Beschreibung', type: 'multilineText' },
      {
        name: 'Zahlungsart',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'stripe', color: 'purpleBright' },
            { name: 'llb', color: 'blueBright' },
            { name: 'bar', color: 'grayBright' },
            { name: 'sonstige', color: 'grayLight1' },
          ],
        },
      },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Ausgaben_Kategorien: {
    name: 'Ausgaben_Kategorien',
    description: 'Konfigurierbare Ausgaben-Kategorien. Brief Abschnitt 5.',
    fields: [
      { name: 'Name', type: 'singleLineText' },
      {
        name: 'MwStSatzStandard',
        type: 'percent',
        options: { precision: 1 },
      },
      { name: 'Farbe', type: 'singleLineText' },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  Ausgaben: {
    name: 'Ausgaben',
    description: 'Ausgaben (manuell erfasst). Brief Abschnitt 5.',
    fields: [
      { name: 'Titel', type: 'singleLineText' },
      {
        name: 'Betrag',
        type: 'currency',
        options: { precision: 2, symbol: 'CHF ' },
      },
      {
        name: 'MwStSatz',
        type: 'percent',
        options: { precision: 1 },
      },
      {
        name: 'MwStBetrag',
        type: 'currency',
        options: { precision: 2, symbol: 'CHF ' },
      },
      { name: 'Datum', type: 'date', options: CH_DATE },
      { name: 'Beschreibung', type: 'multilineText' },
      { name: 'BelegURL', type: 'url' },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  News: {
    name: 'News',
    description: 'News / Blog-Artikel / Zeitungsartikel. CMS-Zusatz.',
    fields: [
      { name: 'Titel', type: 'singleLineText' },
      { name: 'Slug', type: 'singleLineText' },
      { name: 'Kurzbeschreibung', type: 'multilineText' },
      { name: 'Inhalt', type: 'richText' },
      { name: 'TitelbildURL', type: 'url' },
      {
        name: 'Kategorie',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'news', color: 'greenBright' },
            { name: 'zeitungsartikel', color: 'cyanBright' },
            { name: 'pressemitteilung', color: 'purpleBright' },
          ],
        },
      },
      {
        name: 'Status',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'entwurf', color: 'grayBright' },
            { name: 'publiziert', color: 'greenBright' },
          ],
        },
      },
      { name: 'PubliziertAm', type: 'date', options: CH_DATE },
      { name: 'SeoTitel', type: 'singleLineText' },
      { name: 'SeoBeschreibung', type: 'singleLineText' },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Seiteninhalt: {
    name: 'Seiteninhalt',
    description: 'Key-Value Store fuer editierbare Seiten-Texte (Startseite, etc.). CMS-Zusatz.',
    fields: [
      { name: 'Key', type: 'singleLineText', description: 'z.B. startseite_hero_titel, unique' },
      { name: 'Value', type: 'multilineText' },
      { name: 'BearbeitetAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Team_Mitglieder: {
    name: 'Team_Mitglieder',
    description: 'Team-Personen die NICHT Schauspieler sind (Autoren, Vorstand, Organisatoren). CMS-Zusatz.',
    fields: [
      { name: 'Vorname', type: 'singleLineText' },
      { name: 'Nachname', type: 'singleLineText' },
      { name: 'Funktion', type: 'singleLineText', description: 'z.B. Autorin, Vorstandsmitglied' },
      {
        name: 'Kategorie',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'autor', color: 'cyanBright' },
            { name: 'vorstand', color: 'purpleBright' },
            { name: 'organisator', color: 'greenBright' },
          ],
        },
      },
      { name: 'Bio', type: 'richText' },
      { name: 'FotoURL', type: 'url' },
      {
        name: 'Reihenfolge',
        type: 'number',
        options: { precision: 0 },
      },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  FAQ: {
    name: 'FAQ',
    description: 'Häufig gestellte Fragen (Akkordeon auf /faq). CMS-Zusatz.',
    fields: [
      { name: 'Frage', type: 'singleLineText' },
      { name: 'Antwort', type: 'richText' },
      {
        name: 'Reihenfolge',
        type: 'number',
        options: { precision: 0 },
      },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  Rechtliche_Texte: {
    name: 'Rechtliche_Texte',
    description: 'Impressum, Datenschutz, AGB, Stornierung. CMS-Zusatz.',
    fields: [
      {
        name: 'Key',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'impressum', color: 'grayBright' },
            { name: 'datenschutz', color: 'cyanBright' },
            { name: 'agb', color: 'purpleBright' },
            { name: 'stornierung', color: 'orangeBright' },
          ],
        },
      },
      { name: 'Inhalt', type: 'richText' },
      { name: 'BearbeitetAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },

  Newsletter: {
    name: 'Newsletter',
    description: 'Newsletter-Abonnenten (aus Checkout Opt-In). Ticketing-Zusatz.',
    fields: [
      { name: 'Email', type: 'email' },
      { name: 'Vorname', type: 'singleLineText' },
      { name: 'Nachname', type: 'singleLineText' },
      { name: 'OptInDatum', type: 'dateTime', options: CH_DATETIME },
      {
        name: 'Quelle',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'checkout', color: 'greenBright' },
            { name: 'website', color: 'cyanBright' },
            { name: 'manuell', color: 'grayBright' },
          ],
        },
      },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  Produkte: {
    name: 'Produkte',
    description: 'Merchandise-Produkte (v2, leer in v1). Ticketing-Zusatz.',
    fields: [
      { name: 'Name', type: 'singleLineText' },
      { name: 'Beschreibung', type: 'multilineText' },
      {
        name: 'Preis',
        type: 'currency',
        options: { precision: 2, symbol: 'CHF ' },
      },
      { name: 'BildURL', type: 'url' },
      {
        name: 'Lagerbestand',
        type: 'number',
        options: { precision: 0 },
      },
      {
        name: 'Aktiv',
        type: 'checkbox',
        options: { icon: 'check', color: 'greenBright' },
      },
    ],
  },

  Bestellungen: {
    name: 'Bestellungen',
    description: 'Shop-Bestellungen (v2, leer in v1). Ticketing-Zusatz.',
    fields: [
      { name: 'Bestellnummer', type: 'singleLineText' },
      { name: 'ProdukteJSON', type: 'multilineText' },
      {
        name: 'Gesamtbetrag',
        type: 'currency',
        options: { precision: 2, symbol: 'CHF ' },
      },
      { name: 'LieferAdresse', type: 'multilineText' },
      {
        name: 'Status',
        type: 'singleSelect',
        options: {
          choices: [
            { name: 'offen', color: 'grayBright' },
            { name: 'bezahlt', color: 'cyanBright' },
            { name: 'versendet', color: 'purpleBright' },
            { name: 'abgeschlossen', color: 'greenBright' },
            { name: 'storniert', color: 'redBright' },
          ],
        },
      },
      { name: 'ErstelltAm', type: 'dateTime', options: CH_DATETIME },
    ],
  },
}

/**
 * Felder-Ergänzungen für bestehende Tabellen (Users, Events, Buchungen, etc.)
 * Links werden hier OHNE linkedTableId definiert und später nachgezogen.
 */
const FIELD_EXTENSIONS = {
  Users: [
    { name: 'Name', type: 'singleLineText', description: 'Voller Name (alternative zu Vor/Nachname)' },
    {
      name: 'Rollen',
      type: 'multipleSelects',
      options: {
        choices: [
          { name: 'super_admin', color: 'redBright' },
          { name: 'admin_event', color: 'purpleBright' },
          { name: 'admin_finanzen', color: 'cyanBright' },
          { name: 'admin_schauspieler', color: 'greenBright' },
          { name: 'schauspieler', color: 'yellowBright' },
          { name: 'kunde', color: 'grayBright' },
        ],
      },
    },
    { name: 'InviteToken', type: 'singleLineText' },
    { name: 'InviteTokenExpiry', type: 'dateTime', options: CH_DATETIME },
    {
      name: 'InviteStatus',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'pending', color: 'yellowBright' },
          { name: 'accepted', color: 'greenBright' },
          { name: 'expired', color: 'grayBright' },
        ],
      },
    },
    { name: 'EmailVerified', type: 'dateTime', options: CH_DATETIME },
  ],

  Events: [
    { name: 'LogoURL', type: 'url' },
    { name: 'BildURL', type: 'url' },
    { name: 'MenuOptionen', type: 'multilineText', description: 'JSON-Array mit verfügbaren Menüs' },
    { name: 'Stornofrist_Stunden_neu', type: 'number', options: { precision: 0 }, description: 'ignore if already present' },
  ],

  Buchungen: [
    { name: 'MenuOptionenJSON', type: 'multilineText', description: 'Pro Ticket: [{ticket:1, menu:"vegan"}, ...]' },
    { name: 'Allergien', type: 'multilineText' },
    { name: 'Strasse', type: 'singleLineText' },
    { name: 'Hausnummer', type: 'singleLineText' },
    { name: 'PLZ', type: 'singleLineText' },
    { name: 'Ort', type: 'singleLineText' },
    {
      name: 'Land',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'CH', color: 'redBright' },
          { name: 'LI', color: 'blueBright' },
          { name: 'DE', color: 'grayBright' },
          { name: 'AT', color: 'grayLight1' },
        ],
      },
    },
    { name: 'AdresseZusatz', type: 'singleLineText' },
    { name: 'NewsletterAngemeldet', type: 'checkbox', options: { icon: 'check', color: 'greenBright' } },
    {
      name: 'ZahlungsMethode',
      type: 'singleSelect',
      options: {
        choices: [
          { name: 'stripe', color: 'purpleBright' },
          { name: 'llb', color: 'blueBright' },
        ],
      },
    },
    { name: 'MwStBetrag', type: 'currency', options: { precision: 2, symbol: 'CHF ' } },
    { name: 'StripeSessionID', type: 'singleLineText' },
    { name: 'LLBReferenz', type: 'singleLineText' },
    { name: 'BezahltAm', type: 'dateTime', options: CH_DATETIME },
    { name: 'StorniertAm', type: 'dateTime', options: CH_DATETIME },
  ],

  Tickets: [
    { name: 'QRCode', type: 'singleLineText', description: 'Unique QR-Code-Inhalt' },
    { name: 'PDFUrl', type: 'url' },
  ],

  Gutscheine: [
    { name: 'Wert', type: 'currency', options: { precision: 2, symbol: 'CHF ' }, description: 'Gutschein-Nennwert (wert_original Nachfolger)' },
  ],
}

/**
 * Link-Felder, die erst NACH Tabellenerstellung hinzugefügt werden können
 * (weil sie auf andere Tabellen zeigen).
 * Syntax: { source: "TabelleA", name: "FeldName", target: "TabelleB" }
 */
const LINK_FIELDS = [
  // Events → Stuecke + Restaurants
  { source: 'Events', name: 'Stueck', target: 'Stuecke' },
  { source: 'Events', name: 'Restaurant', target: 'Restaurants' },
  { source: 'Events', name: 'ErstelltVon', target: 'Users' },

  // Rollen_im_Stueck → Stuecke
  { source: 'Rollen_im_Stueck', name: 'Stueck', target: 'Stuecke' },

  // Schauspieler → Users
  { source: 'Schauspieler', name: 'User', target: 'Users' },

  // Verfuegbarkeits_Umfragen → Users (ErstelltVon)
  { source: 'Verfuegbarkeits_Umfragen', name: 'ErstelltVon', target: 'Users' },

  // Verfuegbarkeits_Antworten → Umfrage + Schauspieler
  { source: 'Verfuegbarkeits_Antworten', name: 'Umfrage', target: 'Verfuegbarkeits_Umfragen' },
  { source: 'Verfuegbarkeits_Antworten', name: 'Schauspieler', target: 'Schauspieler' },

  // Proben → Stuecke, Users
  { source: 'Proben', name: 'Stueck', target: 'Stuecke' },
  { source: 'Proben', name: 'ErstelltVon', target: 'Users' },

  // Proben_Dokumente → Proben
  { source: 'Proben_Dokumente', name: 'Probe', target: 'Proben' },

  // Proben_Bestaetigung → Proben + Schauspieler
  { source: 'Proben_Bestaetigung', name: 'Probe', target: 'Proben' },
  { source: 'Proben_Bestaetigung', name: 'Schauspieler', target: 'Schauspieler' },

  // Event_Besetzung → Events, Rollen_im_Stueck, Schauspieler
  { source: 'Event_Besetzung', name: 'Event', target: 'Events' },
  { source: 'Event_Besetzung', name: 'Rolle', target: 'Rollen_im_Stueck' },
  { source: 'Event_Besetzung', name: 'Schauspieler', target: 'Schauspieler' },

  // Einnahmen → Buchungen (optional), Users
  { source: 'Einnahmen', name: 'Buchung', target: 'Buchungen' },
  { source: 'Einnahmen', name: 'ErstelltVon', target: 'Users' },

  // Ausgaben → Ausgaben_Kategorien, Users
  { source: 'Ausgaben', name: 'Kategorie', target: 'Ausgaben_Kategorien' },
  { source: 'Ausgaben', name: 'ErstelltVon', target: 'Users' },

  // News → Users
  { source: 'News', name: 'ErstelltVon', target: 'Users' },

  // Seiteninhalt → Users
  { source: 'Seiteninhalt', name: 'BearbeitetVon', target: 'Users' },

  // Rechtliche_Texte → Users
  { source: 'Rechtliche_Texte', name: 'BearbeitetVon', target: 'Users' },

  // Buchungen → Users (KundeUser, zusätzlich zur bestehenden Kunde-Link zu Kunden-Table)
  { source: 'Buchungen', name: 'KundeUser', target: 'Users' },
]

async function addLinkField(schema, source, name, targetName) {
  const table = schema.byName.get(source)
  if (!table) {
    console.log(`  ⚠ Source-Tabelle "${source}" nicht gefunden, skip`)
    return
  }
  if (table.fields.some((f) => f.name === name)) {
    console.log(`  ○ ${source}.${name} existiert bereits`)
    return
  }
  const target = schema.byName.get(targetName)
  if (!target) {
    console.log(`  ⚠ Target-Tabelle "${targetName}" nicht gefunden, skip`)
    return
  }
  const created = await api(
    'POST',
    `/v0/meta/bases/${BASE_ID}/tables/${table.id}/fields`,
    {
      name,
      type: 'multipleRecordLinks',
      options: { linkedTableId: target.id },
    },
  )
  table.fields.push(created)
  console.log(`  ✓ Link ${source}.${name} → ${targetName}`)
}

// --- MAIN ---
console.log('⌛ Lade aktuelles Schema...')
let schema = await loadSchema()
console.log(`   ${schema.tables.length} Tabellen vorhanden`)

console.log('\n📦 Lege neue Tabellen an...')
for (const [key, spec] of Object.entries(TABLE_SPECS)) {
  try {
    await ensureTable(schema, spec)
  } catch (e) {
    console.error(`  ✗ ${key}:`, e.message)
  }
}

console.log('\n🔧 Ergänze Felder in bestehenden Tabellen...')
for (const [tableName, fields] of Object.entries(FIELD_EXTENSIONS)) {
  console.log(`  ${tableName}:`)
  try {
    await ensureFields(schema, tableName, fields)
  } catch (e) {
    console.error(`  ✗ ${tableName}:`, e.message)
  }
}

console.log('\n🔗 Verknüpfe Tabellen über Link-Felder...')
// Schema neu laden damit alle neuen Tabellen-IDs bekannt sind
schema = await loadSchema()
for (const link of LINK_FIELDS) {
  try {
    await addLinkField(schema, link.source, link.name, link.target)
  } catch (e) {
    console.error(`  ✗ ${link.source}.${link.name}:`, e.message)
  }
}

console.log('\n🗂 Benenne Legacy-Tabellen um...')
schema = await loadSchema()
try {
  await renameTable(schema, 'Kunden', 'Kunden_legacy_DELETE_ME')
} catch (e) {
  console.error('  ✗ Kunden rename:', e.message)
}

console.log('\n✅ Fertig. Schema-Zusammenfassung:')
const finalSchema = await loadSchema()
for (const t of finalSchema.tables) {
  console.log(`  ${t.name} (${t.fields.length} Felder) — ${t.id}`)
}
