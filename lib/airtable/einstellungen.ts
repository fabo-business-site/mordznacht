/**
 * Einstellungen — Key-Value-Store für systemweite Konfiguration.
 *
 * Speist sich aus der Airtable-Tabelle `Einstellungen` (Schema v2).
 * Alle Werte werden als String gespeichert — die Parser-Helfer konvertieren
 * bedarfsgerecht zu number/boolean/string.
 *
 * Verwendete Keys (Stand Schema v2):
 *
 *  Storno / Umbuchung (ZUSATZ_STORNO_UMBUCHUNG.md)
 *    storno_frist_stunden            number  — Default 72
 *    umbuchung_frist_stunden         number  — Default 72
 *    bearbeitungsgebuehr             number  — Default 5.00 (CHF)
 *    stripe_gebuehr_abziehen         boolean — Default true
 *    gutschein_option_aktiv          boolean — Default true
 *    geldrueck_option_aktiv          boolean — Default true
 *
 *  Mindestbelegung / Warteliste (ZUSATZ_KAPAZITAET_WARTELISTE.md)
 *    mindestbelegung_warnschwelle_tage  number — Default 14
 *    warteliste_frist_stunden           number — Default 24
 *    warteliste_knapp_schwelle          number — Default 5
 *
 *  Scanner (ZUSATZ_TICKET_SCANNER.md)
 *    scanner_ton_aktiv                  boolean — Default true
 *    scanner_vibration_aktiv            boolean — Default true
 *    scanner_auto_weiter_sekunden       number  — Default 3
 */

import { listAll, updateOne, createOne } from './client'
import { TABLES } from './tables'

type EinstellungenFields = {
  Key?: string
  Value?: string
  Beschreibung?: string
  BearbeitetAm?: string
}

export type EinstellungKey =
  | 'storno_frist_stunden'
  | 'umbuchung_frist_stunden'
  | 'bearbeitungsgebuehr'
  | 'stripe_gebuehr_abziehen'
  | 'gutschein_option_aktiv'
  | 'geldrueck_option_aktiv'
  | 'mindestbelegung_warnschwelle_tage'
  | 'warteliste_frist_stunden'
  | 'warteliste_knapp_schwelle'
  | 'scanner_ton_aktiv'
  | 'scanner_vibration_aktiv'
  | 'scanner_auto_weiter_sekunden'

const DEFAULTS: Record<EinstellungKey, string> = {
  storno_frist_stunden: '72',
  umbuchung_frist_stunden: '72',
  bearbeitungsgebuehr: '5.00',
  stripe_gebuehr_abziehen: 'true',
  gutschein_option_aktiv: 'true',
  geldrueck_option_aktiv: 'true',
  mindestbelegung_warnschwelle_tage: '14',
  warteliste_frist_stunden: '24',
  warteliste_knapp_schwelle: '5',
  scanner_ton_aktiv: 'true',
  scanner_vibration_aktiv: 'true',
  scanner_auto_weiter_sekunden: '3',
}

export type EinstellungenMap = Record<string, string>

/**
 * Lädt alle Einstellungen in einem Call und gibt ein Plain-Object zurück.
 * Fehlt ein Key, wird der Default aus DEFAULTS ergänzt.
 */
export async function getEinstellungen(): Promise<EinstellungenMap> {
  const records = await listAll<EinstellungenFields>(TABLES.Einstellungen)
  const map: EinstellungenMap = { ...DEFAULTS }
  for (const r of records) {
    if (r.fields.Key) map[r.fields.Key] = r.fields.Value ?? ''
  }
  return map
}

/** Schreibt einen einzelnen Key zurück (upsert über Key-Lookup). */
export async function setEinstellung(
  key: EinstellungKey,
  value: string,
): Promise<void> {
  const records = await listAll<EinstellungenFields>(TABLES.Einstellungen, {
    filterByFormula: `{Key} = "${key.replace(/"/g, '\\"')}"`,
    maxRecords: 1,
  })
  const fields = {
    Key: key,
    Value: value,
    BearbeitetAm: new Date().toISOString(),
  }
  if (records[0]) {
    await updateOne(TABLES.Einstellungen, records[0].id, fields)
  } else {
    await createOne(TABLES.Einstellungen, fields)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Typed getter helpers
// ─────────────────────────────────────────────────────────────────────────────

export function getNumber(map: EinstellungenMap, key: EinstellungKey): number {
  const raw = map[key] ?? DEFAULTS[key]
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) ? n : Number.parseFloat(DEFAULTS[key])
}

export function getBoolean(
  map: EinstellungenMap,
  key: EinstellungKey,
): boolean {
  const raw = (map[key] ?? DEFAULTS[key]).toLowerCase()
  return raw === 'true' || raw === '1' || raw === 'yes' || raw === 'ja'
}

export function getString(
  map: EinstellungenMap,
  key: EinstellungKey,
): string {
  return map[key] ?? DEFAULTS[key]
}

// ─────────────────────────────────────────────────────────────────────────────
// Gebühren-Berechnung (aus ZUSATZ_STORNO_UMBUCHUNG.md)
// ─────────────────────────────────────────────────────────────────────────────

export type RueckerstattungBreakdown = {
  brutto: number
  stripeGebuehr: number
  bearbeitungsGebuehr: number
  netto: number
}

export function berechneRueckerstattung(
  brutto: number,
  zahlungsMethode: 'stripe' | 'llb',
  einstellungen: EinstellungenMap,
): RueckerstattungBreakdown {
  let stripeGebuehr = 0
  if (
    zahlungsMethode === 'stripe' &&
    getBoolean(einstellungen, 'stripe_gebuehr_abziehen')
  ) {
    stripeGebuehr = brutto * 0.015 + 0.25
    stripeGebuehr = Math.round(stripeGebuehr * 100) / 100
  }
  const bearbeitungsGebuehr = getNumber(einstellungen, 'bearbeitungsgebuehr')
  const netto = Math.max(0, brutto - stripeGebuehr - bearbeitungsGebuehr)
  return { brutto, stripeGebuehr, bearbeitungsGebuehr, netto }
}
