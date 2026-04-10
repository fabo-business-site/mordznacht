/**
 * Schauspieler-Wrapper.
 *
 * Tabelle: Schauspieler. Wird vom Admin (Rolle admin_schauspieler) zur
 * Ensemble-Pflege genutzt und in späteren Schritten vom Schauspieler-
 * Dashboard gelesen.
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

export type Schauspieler = {
  id: string
  vorname: string
  nachname: string
  profilbildUrl: string | null
  bio: string | null
  rollenBeschreibung: string | null
  telefon: string | null
  notizen: string | null
  aktiv: boolean
  userIds: string[]
}

type SchauspielerFields = {
  Vorname?: string
  Nachname?: string
  ProfilbildURL?: string
  Bio?: string
  RollenBeschreibung?: string
  Telefon?: string
  Notizen?: string
  Aktiv?: boolean
  User?: string[]
}

function rowToSchauspieler(r: {
  id: string
  fields: SchauspielerFields
}): Schauspieler {
  return {
    id: r.id,
    vorname: r.fields.Vorname ?? '',
    nachname: r.fields.Nachname ?? '',
    profilbildUrl: r.fields.ProfilbildURL ?? null,
    bio: r.fields.Bio ?? null,
    rollenBeschreibung: r.fields.RollenBeschreibung ?? null,
    telefon: r.fields.Telefon ?? null,
    notizen: r.fields.Notizen ?? null,
    aktiv: r.fields.Aktiv ?? false,
    userIds: r.fields.User ?? [],
  }
}

export async function getAlleSchauspieler(): Promise<Schauspieler[]> {
  const records = await listAll<SchauspielerFields>(TABLES.Schauspieler, {
    sort: [
      { field: 'Aktiv', direction: 'desc' },
      { field: 'Nachname', direction: 'asc' },
    ],
  })
  return records.map(rowToSchauspieler)
}

export async function getSchauspielerById(
  id: string,
): Promise<Schauspieler | null> {
  try {
    const record = await getById<SchauspielerFields>(
      TABLES.Schauspieler,
      id,
    )
    return record ? rowToSchauspieler(record) : null
  } catch (error) {
    if (error instanceof AirtableError && error.status === 404) return null
    throw error
  }
}

export type SchauspielerInput = {
  vorname?: string
  nachname?: string
  profilbildUrl?: string | null
  bio?: string | null
  rollenBeschreibung?: string | null
  telefon?: string | null
  notizen?: string | null
  aktiv?: boolean
  userIds?: string[]
}

function inputToFields(
  input: SchauspielerInput,
): Partial<SchauspielerFields> {
  const f: Partial<SchauspielerFields> = {}
  if (input.vorname !== undefined) f.Vorname = input.vorname
  if (input.nachname !== undefined) f.Nachname = input.nachname
  if (input.profilbildUrl !== undefined)
    f.ProfilbildURL = input.profilbildUrl ?? undefined
  if (input.bio !== undefined) f.Bio = input.bio ?? undefined
  if (input.rollenBeschreibung !== undefined)
    f.RollenBeschreibung = input.rollenBeschreibung ?? undefined
  if (input.telefon !== undefined) f.Telefon = input.telefon ?? undefined
  if (input.notizen !== undefined) f.Notizen = input.notizen ?? undefined
  if (input.aktiv !== undefined) f.Aktiv = input.aktiv
  if (input.userIds !== undefined) f.User = input.userIds
  return f
}

export async function createSchauspieler(
  input: SchauspielerInput,
): Promise<Schauspieler> {
  const record = await createOne<SchauspielerFields>(
    TABLES.Schauspieler,
    inputToFields(input),
  )
  return rowToSchauspieler(record)
}

export async function updateSchauspieler(
  id: string,
  input: SchauspielerInput,
): Promise<Schauspieler> {
  const record = await updateOne<SchauspielerFields>(
    TABLES.Schauspieler,
    id,
    inputToFields(input),
  )
  return rowToSchauspieler(record)
}

/**
 * Soft-Delete: setzt Aktiv=false. Kein Hart-Delete, weil Event-Besetzungen
 * und Proben-Bestätigungen sonst ins Leere zeigen.
 */
export async function deaktivereSchauspieler(
  id: string,
): Promise<Schauspieler> {
  return updateSchauspieler(id, { aktiv: false })
}

/**
 * Findet den Schauspieler-Record, der mit einem bestimmten User (Airtable-
 * Record-ID in Users) verlinkt ist. Wird vom Schauspieler-Dashboard genutzt,
 * um "wer bin ich?" zu beantworten.
 */
export async function getSchauspielerByUserId(
  userId: string,
): Promise<Schauspieler | null> {
  const record = await findOne<SchauspielerFields>(
    TABLES.Schauspieler,
    `FIND("${userId}", ARRAYJOIN({User})) > 0`,
  )
  return record ? rowToSchauspieler(record) : null
}

/**
 * Nur Aktive — für die Team-Liste im Schauspieler-Dashboard.
 */
export async function getAktiveSchauspieler(): Promise<Schauspieler[]> {
  const records = await listAll<SchauspielerFields>(TABLES.Schauspieler, {
    filterByFormula: `{Aktiv} = TRUE()`,
    sort: [{ field: 'Nachname', direction: 'asc' }],
  })
  return records.map(rowToSchauspieler)
}
