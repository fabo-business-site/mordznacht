/**
 * Einmaliges Skript: Legt einen Super-Admin in der Airtable Users-Tabelle an.
 *
 * Ausführen:
 *   node scripts/create-superadmin.mjs <email> <password>
 *
 * Verwendet AIRTABLE_API_KEY + AIRTABLE_BASE_ID aus .env.local.
 * Falls der Nutzer schon existiert, wird Passwort-Hash + Rollen aktualisiert.
 */

import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'

// .env.local laden (minimal-Parser, keine Abhängigkeit auf dotenv)
const envPath = path.resolve('.env.local')
if (fs.existsSync(envPath)) {
  const raw = fs.readFileSync(envPath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
}

const [, , emailArg, passwordArg] = process.argv
if (!emailArg || !passwordArg) {
  console.error('Usage: node scripts/create-superadmin.mjs <email> <password>')
  process.exit(1)
}

const API_KEY = process.env.AIRTABLE_API_KEY
const BASE_ID = process.env.AIRTABLE_BASE_ID
if (!API_KEY || !BASE_ID) {
  console.error('AIRTABLE_API_KEY oder AIRTABLE_BASE_ID fehlt.')
  process.exit(1)
}

const USERS_TABLE = 'tblGdX64GergUOKVa'
const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}/${USERS_TABLE}`
const HEADERS = {
  Authorization: `Bearer ${API_KEY}`,
  'Content-Type': 'application/json',
}

const email = emailArg.trim().toLowerCase()
console.log(`→ Superadmin anlegen/aktualisieren: ${email}`)

// 1. Bestehenden Datensatz suchen
const filter = encodeURIComponent(`LOWER({Email}) = '${email}'`)
const searchRes = await fetch(
  `${BASE_URL}?filterByFormula=${filter}&maxRecords=1`,
  { headers: HEADERS },
)
if (!searchRes.ok) {
  console.error('Airtable search fehlgeschlagen:', searchRes.status, await searchRes.text())
  process.exit(1)
}
const searchJson = await searchRes.json()
const existing = searchJson.records?.[0]

// 2. Passwort hashen
const passwordHash = await bcrypt.hash(passwordArg, 12)
console.log('→ bcrypt-Hash erzeugt')

// 3. Create oder Update
const fields = {
  Email: email,
  Name: 'Marc Rhyner',
  Vorname: 'Marc',
  Nachname: 'Rhyner',
  Rollen: ['super_admin'],
  Passwort_Hash: passwordHash,
  Aktiv: true,
  Erstellt_am: new Date().toISOString().slice(0, 10),
  InviteStatus: 'accepted',
}

if (existing) {
  console.log(`→ User existiert bereits (${existing.id}), update…`)
  const updateRes = await fetch(`${BASE_URL}/${existing.id}`, {
    method: 'PATCH',
    headers: HEADERS,
    body: JSON.stringify({
      fields: {
        Rollen: fields.Rollen,
        Passwort_Hash: fields.Passwort_Hash,
        Aktiv: true,
        InviteStatus: 'accepted',
      },
    }),
  })
  if (!updateRes.ok) {
    console.error('Update fehlgeschlagen:', updateRes.status, await updateRes.text())
    process.exit(1)
  }
  const updated = await updateRes.json()
  console.log('✓ User aktualisiert:', updated.id)
} else {
  console.log('→ Neuer User, create…')
  const createRes = await fetch(BASE_URL, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({ fields }),
  })
  if (!createRes.ok) {
    console.error('Create fehlgeschlagen:', createRes.status, await createRes.text())
    process.exit(1)
  }
  const created = await createRes.json()
  console.log('✓ User angelegt:', created.id)
}

console.log('\nFertig. Login mit:')
console.log(`  Email:    ${email}`)
console.log(`  Passwort: ${passwordArg}`)
console.log(`  Rollen:   super_admin`)
