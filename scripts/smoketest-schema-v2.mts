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
  getEinstellungen,
  getNumber,
  getBoolean,
  berechneRueckerstattung,
} = await import('../lib/airtable/einstellungen')
const { getWartelisteByEvent } = await import('../lib/airtable/warteliste')

const ein = await getEinstellungen()
console.log('Einstellungen geladen — Keys:', Object.keys(ein).length)
console.log('  storno_frist_stunden:', getNumber(ein, 'storno_frist_stunden'))
console.log('  bearbeitungsgebuehr :', getNumber(ein, 'bearbeitungsgebuehr'))
console.log('  stripe_gebuehr_abziehen:', getBoolean(ein, 'stripe_gebuehr_abziehen'))
console.log('  warteliste_knapp_schwelle:', getNumber(ein, 'warteliste_knapp_schwelle'))

console.log('\nRückerstattungs-Berechnung (Stripe, CHF 120):')
console.log(berechneRueckerstattung(120, 'stripe', ein))
console.log('\nRückerstattungs-Berechnung (LLB, CHF 120):')
console.log(berechneRueckerstattung(120, 'llb', ein))

console.log('\nWarteliste (leerer Event-Test):')
const leer = await getWartelisteByEvent('recDUMMY')
console.log('  Einträge:', leer.length)
