/**
 * Users-Tabelle — Airtable-Wrapper.
 *
 * Ersetzt die Stubs aus lib/auth/users.ts die bisher NotImplementedError
 * geworfen haben. Die Signaturen sind identisch, damit auth.ts unverändert
 * bleibt.
 *
 * Airtable-Felder (Users-Tabelle, Brief Abschnitt 5 + NextAuth-Anforderungen):
 *   - Email            (primary, email)
 *   - Vorname          (single line text)
 *   - Nachname         (single line text)
 *   - Name             (single line text, voller Name)
 *   - Rollen           (multipleSelects: super_admin|admin_event|admin_finanzen|admin_schauspieler|schauspieler|kunde)
 *   - Passwort_Hash    (single line text)
 *   - Aktiv            (checkbox)
 *   - Erstellt_am      (date)
 *   - Letzter_Login    (date)
 *   - InviteToken      (single line text)
 *   - InviteTokenExpiry (date-time)
 *   - InviteStatus     (single select: pending|accepted|expired)
 *   - EmailVerified    (date-time)
 *   - Reset_Token      (single line text) [Legacy aus altem Schema]
 *   - Reset_Token_Ablauf (date) [Legacy]
 *   - Rolle            (single select) [Legacy — NICHT verwenden, Rollen ist Nachfolger]
 */

import {
  AirtableError,
  createOne,
  eq,
  findOne,
  getById,
  listAll,
  updateOne,
} from './client'
import { TABLES } from './tables'
import type { Role } from '@/lib/auth/roles'

/** Shape eines Users wie wir ihn im Code verwenden (camelCase). */
export type DbUser = {
  id: string
  email: string
  name: string | null
  vorname: string | null
  nachname: string | null
  rollen: Role[]
  passwordHash: string | null
  emailVerified: Date | null
  aktiv: boolean
  erstelltAm: Date | null
  letzterLogin: Date | null
  inviteToken: string | null
  inviteTokenExpiry: Date | null
  inviteStatus: 'pending' | 'accepted' | 'expired' | null
}

/** Shape der Airtable-Rohdaten — direkt aus dem REST-Response. */
type UserFields = {
  Email?: string
  Vorname?: string
  Nachname?: string
  Name?: string
  Rollen?: Role[]
  Passwort_Hash?: string
  Aktiv?: boolean
  Erstellt_am?: string
  Letzter_Login?: string
  InviteToken?: string
  InviteTokenExpiry?: string
  InviteStatus?: 'pending' | 'accepted' | 'expired'
  EmailVerified?: string
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

function toDbUser(record: {
  id: string
  fields: UserFields
}): DbUser {
  const f = record.fields
  const name =
    f.Name?.trim() ||
    [f.Vorname, f.Nachname].filter(Boolean).join(' ').trim() ||
    null
  return {
    id: record.id,
    email: f.Email ?? '',
    name,
    vorname: f.Vorname ?? null,
    nachname: f.Nachname ?? null,
    rollen: f.Rollen ?? [],
    passwordHash: f.Passwort_Hash ?? null,
    emailVerified: parseDate(f.EmailVerified),
    aktiv: f.Aktiv ?? false,
    erstelltAm: parseDate(f.Erstellt_am),
    letzterLogin: parseDate(f.Letzter_Login),
    inviteToken: f.InviteToken ?? null,
    inviteTokenExpiry: parseDate(f.InviteTokenExpiry),
    inviteStatus: f.InviteStatus ?? null,
  }
}

// --- Öffentliche API ---

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const normalized = email.trim().toLowerCase()
  // Airtable's LOWER() + Feld-Vergleich, damit Case-Insensitive gematcht wird
  const formula = `LOWER({Email}) = "${normalized.replace(/"/g, '\\"')}"`
  const record = await findOne<UserFields>(TABLES.Users, formula)
  return record ? toDbUser(record) : null
}

export async function getUserById(id: string): Promise<DbUser | null> {
  const record = await getById<UserFields>(TABLES.Users, id)
  return record ? toDbUser(record) : null
}

export async function getUserByInviteToken(
  token: string,
): Promise<DbUser | null> {
  const record = await findOne<UserFields>(TABLES.Users, eq('InviteToken', token))
  return record ? toDbUser(record) : null
}

export type CreateCustomerInput = {
  email: string
  name: string
  passwordHash: string
  vorname?: string
  nachname?: string
}

export async function createCustomer(
  input: CreateCustomerInput,
): Promise<DbUser> {
  const email = input.email.trim().toLowerCase()

  // Doppelte Emails hart verhindern — Airtable hat keine Unique-Constraints
  const existing = await getUserByEmail(email)
  if (existing) {
    const err = new AirtableError(
      409,
      { error: 'DUPLICATE_EMAIL' },
      `Email bereits registriert: ${email}`,
    )
    throw err
  }

  const fields: UserFields = {
    Email: email,
    Name: input.name,
    Vorname: input.vorname,
    Nachname: input.nachname,
    Rollen: ['kunde'],
    Passwort_Hash: input.passwordHash,
    Aktiv: true,
    Erstellt_am: new Date().toISOString().slice(0, 10),
    InviteStatus: 'pending',
  }
  const record = await createOne<UserFields>(TABLES.Users, fields)
  return toDbUser(record)
}

export async function touchLastLogin(id: string): Promise<void> {
  try {
    await updateOne<UserFields>(TABLES.Users, id, {
      Letzter_Login: new Date().toISOString().slice(0, 10),
    })
  } catch (error) {
    // Logins dürfen nicht scheitern nur weil der Timestamp nicht geschrieben
    // werden konnte. Still ignorieren, aber in Server-Logs zeigen.
    console.warn('[airtable/users] touchLastLogin fehlgeschlagen:', error)
  }
}

export async function markEmailVerified(id: string): Promise<void> {
  await updateOne<UserFields>(TABLES.Users, id, {
    EmailVerified: new Date().toISOString(),
    InviteStatus: 'accepted',
  })
}

export async function updateUserRollen(
  id: string,
  rollen: Role[],
): Promise<DbUser> {
  const record = await updateOne<UserFields>(TABLES.Users, id, { Rollen: rollen })
  return toDbUser(record)
}

/**
 * Listet alle User, sortiert nach Erstellungsdatum (neueste zuerst).
 * Wird vom Admin-Users-Bereich genutzt (Schritt 20).
 */
export async function getAlleUsers(): Promise<DbUser[]> {
  const records = await listAll<UserFields>(TABLES.Users, {
    sort: [{ field: 'Erstellt_am', direction: 'desc' }],
  })
  return records.map(toDbUser)
}

/** Setzt den Aktiv-Status eines Users (Soft-Deaktivierung). */
export async function updateUserAktiv(
  id: string,
  aktiv: boolean,
): Promise<DbUser> {
  const record = await updateOne<UserFields>(TABLES.Users, id, { Aktiv: aktiv })
  return toDbUser(record)
}

/**
 * Legt einen neuen User durch den Admin an (nicht Self-Service).
 * Der Admin übergibt ein Temp-Passwort — der User kann sich damit ab
 * sofort einloggen und sollte es möglichst bald ändern.
 */
export type CreateAdminUserInput = {
  email: string
  name: string
  vorname?: string
  nachname?: string
  rollen: Role[]
  passwordHash: string
}

export async function createAdminUser(
  input: CreateAdminUserInput,
): Promise<DbUser> {
  const email = input.email.trim().toLowerCase()
  const existing = await getUserByEmail(email)
  if (existing) {
    throw new AirtableError(
      409,
      { error: 'DUPLICATE_EMAIL' },
      `Email bereits registriert: ${email}`,
    )
  }
  const fields: UserFields = {
    Email: email,
    Name: input.name,
    Vorname: input.vorname,
    Nachname: input.nachname,
    Rollen: input.rollen,
    Passwort_Hash: input.passwordHash,
    Aktiv: true,
    Erstellt_am: new Date().toISOString().slice(0, 10),
    InviteStatus: 'accepted',
  }
  const record = await createOne<UserFields>(TABLES.Users, fields)
  return toDbUser(record)
}
