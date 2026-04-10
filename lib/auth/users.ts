/**
 * User-Lookup — Re-Export aus dem Airtable-Layer.
 *
 * Diese Datei war in Schritt 5 ein Stub mit NotImplementedError. In Schritt 7
 * haben wir den Airtable-Layer (lib/airtable/users.ts) gebaut — dieser Export
 * macht die Funktionen unter dem bisherigen Pfad verfügbar, sodass auth.ts
 * und die Registrierungs-API-Route unverändert weiter funktionieren.
 */

export {
  getUserByEmail,
  getUserById,
  getUserByInviteToken,
  createCustomer,
  touchLastLogin,
  markEmailVerified,
  updateUserRollen,
} from '@/lib/airtable/users'
export type { DbUser, CreateCustomerInput } from '@/lib/airtable/users'

// Legacy-Error-Klasse für rückwärtskompatible Callsites aus Schritt 5
// (siehe app/api/auth/register/route.ts). Wird jetzt nicht mehr geworfen,
// bleibt aber als Typ-Export stehen damit bestehender Code kompiliert.
export class NotImplementedError extends Error {
  constructor(fn: string) {
    super(`${fn} nicht implementiert — dieser Pfad sollte nie erreicht werden`)
    this.name = 'NotImplementedError'
  }
}
