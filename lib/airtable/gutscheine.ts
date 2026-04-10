/**
 * Gutscheine-Wrapper.
 *
 * - validateGutschein() prüft Code, Status, Ablauf und Restwert
 * - markEingeloest() schreibt den Code als Eingelöst nach erfolgreicher Buchung
 *
 * In v1 verfällt das Restguthaben — wenn der Wert grösser als der
 * Buchungsbetrag ist, wird der Code trotzdem komplett verbraucht.
 */

import { randomBytes } from 'node:crypto'
import { createOne, findOne, getById, updateOne } from './client'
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
  Erstellt_am?: string
  Ablauf_am?: string
  Kaeufer_Name?: string
  Kaeufer_Email?: string
  Empfaenger_Name?: string
  Empfaenger_Email?: string
  Persoenliche_Nachricht?: string
  Zahlungsreferenz?: string
  Eingeloest_bei_Buchungsnummer?: string
}

export type Gutschein = {
  id: string
  code: string
  wert: number
  wertVerbleibend: number
  status: GutscheinStatus
  kaeuferName: string | null
  kaeuferEmail: string | null
  empfaengerName: string | null
  empfaengerEmail: string | null
  persoenlicheNachricht: string | null
  erstelltAm: Date | null
  ablaufAm: Date | null
}

function rowToGutschein(r: {
  id: string
  fields: GutscheinFields
}): Gutschein {
  const wert = r.fields.Wert ?? r.fields.Wert_original ?? 0
  return {
    id: r.id,
    code: r.fields.Code ?? '',
    wert,
    wertVerbleibend: r.fields.Wert_verbleibend ?? wert,
    status: r.fields.Status ?? 'Aktiv',
    kaeuferName: r.fields.Kaeufer_Name ?? null,
    kaeuferEmail: r.fields.Kaeufer_Email ?? null,
    empfaengerName: r.fields.Empfaenger_Name ?? null,
    empfaengerEmail: r.fields.Empfaenger_Email ?? null,
    persoenlicheNachricht: r.fields.Persoenliche_Nachricht ?? null,
    erstelltAm: r.fields.Erstellt_am ? new Date(r.fields.Erstellt_am) : null,
    ablaufAm: r.fields.Ablauf_am ? new Date(r.fields.Ablauf_am) : null,
  }
}

/**
 * Erzeugt einen neuen, unverwechselbaren Gutschein-Code im Format
 * `MZN-<YY>-<4 Block>-<4 Block>`. 8 Hex-Zeichen nach dem Jahr sind
 * genug Entropie für den erwartbaren Ausstellungsstrom und bleiben
 * gleichzeitig am Telefon diktierbar.
 */
export function generateGutscheinCode(jahr: number = new Date().getFullYear()): string {
  const raw = randomBytes(4).toString('hex').toUpperCase()
  return `MZN-${String(jahr).slice(-2)}-${raw.slice(0, 4)}-${raw.slice(4, 8)}`
}

export async function createGutschein(input: {
  wert: number
  kaeuferName: string
  kaeuferEmail: string
  empfaengerName?: string
  empfaengerEmail?: string
  persoenlicheNachricht?: string
  zahlungsreferenz?: string
  gueltigJahre?: number
}): Promise<Gutschein> {
  const code = generateGutscheinCode()
  const jahre = input.gueltigJahre ?? 3
  const ablauf = new Date()
  ablauf.setFullYear(ablauf.getFullYear() + jahre)

  const fields: Partial<GutscheinFields> = {
    Code: code,
    Wert: input.wert,
    Wert_original: input.wert,
    Wert_verbleibend: input.wert,
    Status: 'Aktiv',
    Erstellt_am: new Date().toISOString().slice(0, 10),
    Ablauf_am: ablauf.toISOString().slice(0, 10),
    Kaeufer_Name: input.kaeuferName,
    Kaeufer_Email: input.kaeuferEmail,
    Empfaenger_Name: input.empfaengerName,
    Empfaenger_Email: input.empfaengerEmail,
    Persoenliche_Nachricht: input.persoenlicheNachricht,
    Zahlungsreferenz: input.zahlungsreferenz,
  }
  const created = await createOne<GutscheinFields>(TABLES.Gutscheine, fields)
  return rowToGutschein(created)
}

export async function getGutscheinById(id: string): Promise<Gutschein | null> {
  const record = await getById<GutscheinFields>(TABLES.Gutscheine, id)
  return record ? rowToGutschein(record) : null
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
