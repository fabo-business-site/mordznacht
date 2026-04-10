/**
 * Proben-Wrapper.
 *
 * Tabelle: Proben. Wird vom Schauspieler-Manager gepflegt und später
 * im Schauspieler-Dashboard angezeigt.
 */

import {
  listAll,
  getById,
  createOne,
  updateOne,
  deleteOne,
  findOne,
  AirtableError,
} from './client'
import { TABLES } from './tables'

export type Probe = {
  id: string
  titel: string
  datum: Date | null
  uhrzeit: string | null
  ort: string | null
  notizen: string | null
  stueckIds: string[]
  erstelltAm: Date | null
}

type ProbenFields = {
  Titel?: string
  Datum?: string
  Uhrzeit?: string
  Ort?: string
  Notizen?: string
  Stueck?: string[]
  ErstelltVon?: string[]
  ErstelltAm?: string
}

function rowToProbe(r: { id: string; fields: ProbenFields }): Probe {
  return {
    id: r.id,
    titel: r.fields.Titel ?? '',
    datum: r.fields.Datum ? new Date(r.fields.Datum) : null,
    uhrzeit: r.fields.Uhrzeit ?? null,
    ort: r.fields.Ort ?? null,
    notizen: r.fields.Notizen ?? null,
    stueckIds: r.fields.Stueck ?? [],
    erstelltAm: r.fields.ErstelltAm ? new Date(r.fields.ErstelltAm) : null,
  }
}

/**
 * Listet alle Proben, sortiert nach Datum aufsteigend.
 * Bei `zukunftNur=true` werden vergangene Proben ausgeblendet.
 */
export async function getAlleProben(
  opts: { zukunftNur?: boolean } = {},
): Promise<Probe[]> {
  const records = await listAll<ProbenFields>(TABLES.Proben, {
    sort: [{ field: 'Datum', direction: 'asc' }],
  })
  const rows = records.map(rowToProbe)
  if (opts.zukunftNur) {
    const gestern = Date.now() - 24 * 60 * 60 * 1000
    return rows.filter((p) => p.datum && p.datum.getTime() >= gestern)
  }
  return rows
}

export async function getProbeById(id: string): Promise<Probe | null> {
  try {
    const record = await getById<ProbenFields>(TABLES.Proben, id)
    return record ? rowToProbe(record) : null
  } catch (error) {
    if (error instanceof AirtableError && error.status === 404) return null
    throw error
  }
}

export type ProbeInput = {
  titel?: string
  datum?: string // YYYY-MM-DD
  uhrzeit?: string | null
  ort?: string | null
  notizen?: string | null
  stueckIds?: string[]
}

function inputToFields(input: ProbeInput): Partial<ProbenFields> {
  const f: Partial<ProbenFields> = {}
  if (input.titel !== undefined) f.Titel = input.titel
  if (input.datum !== undefined) f.Datum = input.datum
  if (input.uhrzeit !== undefined) f.Uhrzeit = input.uhrzeit ?? undefined
  if (input.ort !== undefined) f.Ort = input.ort ?? undefined
  if (input.notizen !== undefined) f.Notizen = input.notizen ?? undefined
  if (input.stueckIds !== undefined) f.Stueck = input.stueckIds
  return f
}

export async function createProbe(input: ProbeInput): Promise<Probe> {
  const record = await createOne<ProbenFields>(TABLES.Proben, {
    ...inputToFields(input),
    ErstelltAm: new Date().toISOString(),
  })
  return rowToProbe(record)
}

export async function updateProbe(
  id: string,
  input: ProbeInput,
): Promise<Probe> {
  const record = await updateOne<ProbenFields>(
    TABLES.Proben,
    id,
    inputToFields(input),
  )
  return rowToProbe(record)
}

export async function deleteProbe(id: string): Promise<void> {
  await deleteOne(TABLES.Proben, id)
}

// --- Proben_Bestaetigung ---

export type ProbeBestaetigungStatus = 'dabei' | 'verhindert'

export type ProbeBestaetigung = {
  id: string
  probeId: string | null
  schauspielerId: string | null
  status: ProbeBestaetigungStatus | null
  erstelltAm: Date | null
}

type ProbeBestaetigungFields = {
  Probe?: string[]
  Schauspieler?: string[]
  Status?: ProbeBestaetigungStatus
  ErstelltAm?: string
}

function rowToBestaetigung(r: {
  id: string
  fields: ProbeBestaetigungFields
}): ProbeBestaetigung {
  return {
    id: r.id,
    probeId: r.fields.Probe?.[0] ?? null,
    schauspielerId: r.fields.Schauspieler?.[0] ?? null,
    status: r.fields.Status ?? null,
    erstelltAm: r.fields.ErstelltAm ? new Date(r.fields.ErstelltAm) : null,
  }
}

/**
 * Alle Bestätigungen eines Schauspielers (für Dashboard-Vorausfüllung).
 */
export async function getBestaetigungenFuerSchauspieler(
  schauspielerId: string,
): Promise<ProbeBestaetigung[]> {
  const records = await listAll<ProbeBestaetigungFields>(
    TABLES.Proben_Bestaetigung,
    {
      filterByFormula: `FIND("${schauspielerId}", ARRAYJOIN({Schauspieler})) > 0`,
    },
  )
  return records.map(rowToBestaetigung)
}

/**
 * Upsert auf Proben_Bestaetigung — pro (Probe × Schauspieler) existiert
 * höchstens ein Record. Wird vom Schauspieler-Dashboard beim Klick auf
 * "Dabei" / "Verhindert" aufgerufen.
 */
export async function setProbeStatus(input: {
  probeId: string
  schauspielerId: string
  status: ProbeBestaetigungStatus
}): Promise<ProbeBestaetigung> {
  const formula = `AND(FIND("${input.probeId}", ARRAYJOIN({Probe})) > 0, FIND("${input.schauspielerId}", ARRAYJOIN({Schauspieler})) > 0)`
  const existing = await findOne<ProbeBestaetigungFields>(
    TABLES.Proben_Bestaetigung,
    formula,
  )
  if (existing) {
    const updated = await updateOne<ProbeBestaetigungFields>(
      TABLES.Proben_Bestaetigung,
      existing.id,
      { Status: input.status },
    )
    return rowToBestaetigung(updated)
  }
  const created = await createOne<ProbeBestaetigungFields>(
    TABLES.Proben_Bestaetigung,
    {
      Probe: [input.probeId],
      Schauspieler: [input.schauspielerId],
      Status: input.status,
      ErstelltAm: new Date().toISOString(),
    },
  )
  return rowToBestaetigung(created)
}
