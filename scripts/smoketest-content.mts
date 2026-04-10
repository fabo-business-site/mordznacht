import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envText = readFileSync(resolve(__dirname, '..', '.env.local'), 'utf8')
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
}

const {
  getAlleStuecke,
  getAktiveSchauspieler,
  getAktiveRestaurants,
  getAktiveTeamMitglieder,
  getPublizierteNews,
  getSeiteninhalt,
  getRechtlicherText,
} = await import('../lib/airtable/content')

const [s, sch, r, t, n, si, imp] = await Promise.all([
  getAlleStuecke(),
  getAktiveSchauspieler(),
  getAktiveRestaurants(),
  getAktiveTeamMitglieder(),
  getPublizierteNews(),
  getSeiteninhalt(),
  getRechtlicherText('impressum'),
])

console.log('Stuecke:', s.length)
for (const x of s) {
  console.log(`  - ${x.titel}`)
  console.log(`    kurz: ${(x.kurzbeschreibung ?? '').slice(0, 90)}…`)
  console.log(`    beschr chars: ${(x.beschreibung ?? '').length}`)
}
console.log('\nSchauspieler:', sch.length)
for (const x of sch) {
  console.log(`  - ${x.vorname} ${x.nachname} · Bio chars: ${(x.bio ?? '').length} · Rolle: ${x.rollenBeschreibung}`)
}
console.log('\nRestaurants:', r.length, '—', r.map((x) => x.name).join(', '))
console.log('\nTeam:', t.length)
for (const x of t) {
  console.log(`  - ${x.vorname} ${x.nachname} (${x.kategorie}) — ${x.funktion}`)
}
console.log('\nNews:', n.length)
for (const x of n) console.log(`  - [${x.kategorie}] ${x.titel}`)
console.log('\nHero-Untertitel:', si.startseite_hero_untertitel?.slice(0, 120))
console.log('Kontakt:', si.kontakt_email, '|', si.kontakt_telefon, '|', si.kontakt_adresse)
console.log('Impressum chars:', imp.length)
