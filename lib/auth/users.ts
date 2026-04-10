/**
 * User-Lookup gegen Airtable (Users-Tabelle aus Brief Abschnitt 5).
 *
 * WICHTIG: In Schritt 5 (jetzt) ist der Airtable-Layer noch nicht gebaut —
 * siehe lib/airtable/ (Schritt 7). Diese Datei definiert schon heute die
 * Funktions-Signaturen und wirft `NotImplementedError`, damit NextAuth-Calls
 * klar ins Leere laufen und der Fehler aussagekräftig ist.
 *
 * In Schritt 7 werden die Implementierungen hinzugefügt — die Signaturen
 * bleiben gleich, sodass auth.ts unverändert bleibt.
 */

import type { Role } from '@/lib/auth/roles'

export type DbUser = {
  id: string
  email: string
  name: string | null
  rollen: Role[]
  passwordHash: string | null
  emailVerified: Date | null
  aktiv: boolean
}

export class NotImplementedError extends Error {
  constructor(fn: string) {
    super(
      `${fn} ist noch nicht implementiert — wird in Schritt 7 (Airtable-Layer) ergänzt.`,
    )
    this.name = 'NotImplementedError'
  }
}

/**
 * Sucht einen User anhand seiner E-Mail-Adresse.
 * Rückgabe: null wenn kein User gefunden wurde.
 */
export async function getUserByEmail(_email: string): Promise<DbUser | null> {
  throw new NotImplementedError('getUserByEmail')
}

/**
 * Sucht einen User anhand seiner Airtable-Record-ID.
 */
export async function getUserById(_id: string): Promise<DbUser | null> {
  throw new NotImplementedError('getUserById')
}

/**
 * Legt einen neuen Kunden an (kunde-Rolle). Wird aus der Registrierung
 * aufgerufen. Double-Opt-In-Flow folgt in Schritt 5.5 / 7.
 */
export async function createCustomer(_params: {
  email: string
  name: string
  passwordHash: string
}): Promise<DbUser> {
  throw new NotImplementedError('createCustomer')
}

/**
 * Aktualisiert den letzten Login-Zeitstempel eines Users.
 * Wird nach erfolgreichem signIn aus auth.ts getriggert (Brief Abschnitt 5:
 * Users.LetzterLogin).
 */
export async function touchLastLogin(_id: string): Promise<void> {
  // Fehler hier bewusst nur loggen statt werfen — Login darf nicht fehlschlagen
  // nur weil der Timestamp nicht geschrieben werden konnte. Wird in Schritt 7
  // mit Airtable verdrahtet.
}
