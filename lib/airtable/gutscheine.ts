/**
 * Gutscheine-Wrapper.
 *
 * - validateGutschein() prüft Code, Status, Ablauf und Restwert
 * - markEingeloest() schreibt den Code als Eingelöst nach erfolgreicher Buchung
 *
 * In v1 verfällt das Restguthaben — wenn der Wert grösser als der
 * Buchungsbetrag ist, wird der Code trotzdem komplett verbraucht.
 */

import { findOne, updateOne } from './client'
import { TABLES } from './tables'

export type GutscheinStatus = 'Aktiv' | 'Eingelöst' | 'Abgelaufen' | 'Storniert'

export type GutscheinValidation =
  | { ok: true; id: string; code: string; wert: number; restwert: number }
  | { ok: false; reason: string }

type GutscheinFields = {
  Code?: string
  Wert?: number
  Wert_original?: number
  Wert_verbleibend?: number
  Status?: GutscheinStatus
  Ablauf_am?: string
  Eingeloest_bei_Buchungsnummer?: string
}

export async function validateGutschein(
  codeRaw: string,
): Promise<GutscheinValidation> {
  const code = codeRaw.trim().toUpperCase()
  if (!code) return { ok: false, reason: 'Bitte Gutschein-Code eingeben.' }

  const escaped = code.replace(/"/g, '\\"')
  const record = await findOne<GutscheinFields>(
    TABLES.Gutscheine,
    `UPPER({Code}) = "${escaped}"`,
  )
  if (!record) return { ok: false, reason: 'Code nicht gefunden.' }

  const f = record.fields
  if (f.Status === 'Eingelöst')
    return { ok: false, reason: 'Code wurde bereits eingelöst.' }
  if (f.Status === 'Abgelaufen')
    return { ok: false, reason: 'Code ist abgelaufen.' }
  if (f.Status === 'Storniert')
    return { ok: false, reason: 'Code ist storniert.' }

  if (f.Ablauf_am) {
    const ablauf = new Date(f.Ablauf_am)
    if (Number.isFinite(ablauf.getTime()) && ablauf.getTime() < Date.now()) {
      return { ok: false, reason: 'Code ist abgelaufen.' }
    }
  }

  const wert = f.Wert ?? f.Wert_original ?? 0
  const restwert = f.Wert_verbleibend ?? wert
  if (restwert <= 0) return { ok: false, reason: 'Kein Restguthaben.' }

  return {
    ok: true,
    id: record.id,
    code: f.Code ?? code,
    wert,
    restwert,
  }
}

/**
 * Markiert den Gutschein als eingelöst und hinterlegt die Buchungsnummer.
 * Wird vom Checkout am Ende eines erfolgreichen Buchungs-Schrittes aufgerufen.
 */
export async function markGutscheinEingeloest(
  gutscheinId: string,
  buchungsnummer: string,
): Promise<void> {
  await updateOne<GutscheinFields>(TABLES.Gutscheine, gutscheinId, {
    Status: 'Eingelöst',
    Wert_verbleibend: 0,
    Eingeloest_bei_Buchungsnummer: buchungsnummer,
  })
}
