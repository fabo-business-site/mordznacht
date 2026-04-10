/**
 * Verfügbarkeits-Umfragen-Wrapper.
 *
 * Schauspieler-Manager erstellt Umfragen mit mehreren Datums-Vorschlägen
 * (Feld DatenJSON = JSON-Array YYYY-MM-DD). Schauspieler kreuzen später
 * in ihrem Dashboard pro Datum "verfügbar" oder "nicht" an — das legt
 * jeweils einen Record in Verfuegbarkeits_Antworten an.
 */

import {
  listAll,
  getById,
  createOne,
  updateOne,
  findOne,
  AirtableError,
} from './client'
import { TABLES } from './tables'

export type UmfrageStatus = 'offen' | 'geschlossen'

export type Umfrage = {
  id: string
  titel: string
  daten: string[] // ISO YYYY-MM-DD
  status: UmfrageStatus
  deadline: Date | null
  erstelltAm: Date | null
  antwortIds: string[]
}

type UmfrageFields = {
  Titel?: string
  DatenJSON?: string
  Status?: UmfrageStatus
  Deadline?: string
  ErstelltAm?: string
  ErstelltVon?: string[]
  Verfuegbarkeits_Antworten?: string[]
}

function parseDatenJson(raw?: string): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed))
      return parsed.filter((d): d is string => typeof d === 'string')
    return []
  } catch {
    return []
  }
}

function rowToUmfrage(r: { id: string; fields: UmfrageFields }): Umfrage {
  return {
    id: r.id,
    titel: r.fields.Titel ?? '',
    daten: parseDatenJson(r.fields.DatenJSON),
    status: r.fields.Status ?? 'offen',
    deadline: r.fields.Deadline ? new Date(r.fields.Deadline) : null,
    erstelltAm: r.fields.ErstelltAm ? new Date(r.fields.ErstelltAm) : null,
    antwortIds: r.fields.Verfuegbarkeits_Antworten ?? [],
  }
}

export async function getAlleUmfragen(): Promise<Umfrage[]> {
  const records = await listAll<UmfrageFields>(
    TABLES.Verfuegbarkeits_Umfragen,
    { sort: [{ field: 'ErstelltAm', direction: 'desc' }] },
  )
  return records.map(rowToUmfrage)
}

export async function getUmfrageById(id: string): Promise<Umfrage | null> {
  try {
    const record = await getById<UmfrageFields>(
      TABLES.Verfuegbarkeits_Umfragen,
      id,
    )
    return record ? rowToUmfrage(record) : null
  } catch (error) {
    if (error instanceof AirtableError && error.status === 404) return null
    throw error
  }
}

export type UmfrageInput = {
  titel: string
  daten: string[] // YYYY-MM-DD Strings
  deadline?: string | null // YYYY-MM-DD
  status?: UmfrageStatus
}

export async function createUmfrage(input: UmfrageInput): Promise<Umfrage> {
  const fields: Partial<UmfrageFields> = {
    Titel: input.titel,
    DatenJSON: JSON.stringify(input.daten),
    Status: input.status ?? 'offen',
    ErstelltAm: new Date().toISOString(),
  }
  if (input.deadline) fields.Deadline = input.deadline
  const record = await createOne<UmfrageFields>(
    TABLES.Verfuegbarkeits_Umfragen,
    fields,
  )
  return rowToUmfrage(record)
}

/**
 * Setzt den Status einer Umfrage auf "geschlossen".
 * Kein Hart-Delete — die Antworten der Schauspieler bleiben erhalten.
 */
export async function schliesseUmfrage(id: string): Promise<Umfrage> {
  const record = await updateOne<UmfrageFields>(
    TABLES.Verfuegbarkeits_Umfragen,
    id,
    { Status: 'geschlossen' },
  )
  return rowToUmfrage(record)
}

// --- Verfuegbarkeits_Antworten (read-only für Admin) ---

export type Antwort = {
  id: string
  datum: Date | null
  verfuegbar: boolean
  umfrageId: string | null
  schauspielerId: string | null
  erstelltAm: Date | null
}

type AntwortFields = {
  Datum?: string
  Verfuegbar?: boolean
  ErstelltAm?: string
  Umfrage?: string[]
  Schauspieler?: string[]
}

function rowToAntwort(r: { id: string; fields: AntwortFields }): Antwort {
  return {
    id: r.id,
    datum: r.fields.Datum ? new Date(r.fields.Datum) : null,
    verfuegbar: r.fields.Verfuegbar ?? false,
    umfrageId: r.fields.Umfrage?.[0] ?? null,
    schauspielerId: r.fields.Schauspieler?.[0] ?? null,
    erstelltAm: r.fields.ErstelltAm ? new Date(r.fields.ErstelltAm) : null,
  }
}

/**
 * Liest alle Antworten einer Umfrage. Wird im Admin-Detail benötigt, um
 * die Verfügbarkeits-Matrix anzuzeigen.
 */
export async function getAntwortenFuerUmfrage(
  umfrageId: string,
): Promise<Antwort[]> {
  const records = await listAll<AntwortFields>(
    TABLES.Verfuegbarkeits_Antworten,
    {
      filterByFormula: `FIND("${umfrageId}", ARRAYJOIN({Umfrage})) > 0`,
    },
  )
  return records.map(rowToAntwort)
}

/**
 * Alle offenen Umfragen — für das Schauspieler-Dashboard.
 */
export async function getOffeneUmfragen(): Promise<Umfrage[]> {
  const records = await listAll<UmfrageFields>(
    TABLES.Verfuegbarkeits_Umfragen,
    {
      filterByFormula: `{Status} = "offen"`,
      sort: [{ field: 'ErstelltAm', direction: 'desc' }],
    },
  )
  return records.map(rowToUmfrage)
}

/**
 * Alle Antworten eines Schauspielers zu einer Umfrage — für das
 * Verfügbarkeits-Formular im Dashboard (Vorausfüllen).
 */
export async function getAntwortenFuerSchauspieler(
  umfrageId: string,
  schauspielerId: string,
): Promise<Antwort[]> {
  const records = await listAll<AntwortFields>(
    TABLES.Verfuegbarkeits_Antworten,
    {
      filterByFormula: `AND(FIND("${umfrageId}", ARRAYJOIN({Umfrage})) > 0, FIND("${schauspielerId}", ARRAYJOIN({Schauspieler})) > 0)`,
    },
  )
  return records.map(rowToAntwort)
}

/**
 * Upsert einer einzelnen Antwort (Umfrage × Schauspieler × Datum).
 * Wenn bereits eine Antwort für dieses Tripel existiert, wird sie
 * aktualisiert — sonst neu angelegt.
 */
export async function upsertAntwort(input: {
  umfrageId: string
  schauspielerId: string
  datum: string // YYYY-MM-DD
  verfuegbar: boolean
}): Promise<Antwort> {
  const escDatum = input.datum.replace(/"/g, '\\"')
  const formula = `AND(FIND("${input.umfrageId}", ARRAYJOIN({Umfrage})) > 0, FIND("${input.schauspielerId}", ARRAYJOIN({Schauspieler})) > 0, DATETIME_FORMAT({Datum}, "YYYY-MM-DD") = "${escDatum}")`
  const existing = await findOne<AntwortFields>(
    TABLES.Verfuegbarkeits_Antworten,
    formula,
  )
  if (existing) {
    const updated = await updateOne<AntwortFields>(
      TABLES.Verfuegbarkeits_Antworten,
      existing.id,
      { Verfuegbar: input.verfuegbar },
    )
    return rowToAntwort(updated)
  }
  const created = await createOne<AntwortFields>(
    TABLES.Verfuegbarkeits_Antworten,
    {
      Umfrage: [input.umfrageId],
      Schauspieler: [input.schauspielerId],
      Datum: input.datum,
      Verfuegbar: input.verfuegbar,
      ErstelltAm: new Date().toISOString(),
    },
  )
  return rowToAntwort(created)
}
