/**
 * Rollen-System gemäss Projektbrief Abschnitt 3.
 * Eine Person kann mehrere Admin-Rollen gleichzeitig haben (Array).
 * super_admin hat immer Zugriff auf alles.
 */

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN_EVENT: 'admin_event',
  ADMIN_FINANZEN: 'admin_finanzen',
  ADMIN_SCHAUSPIELER: 'admin_schauspieler',
  SCHAUSPIELER: 'schauspieler',
  KUNDE: 'kunde',
} as const

export type Role = (typeof ROLES)[keyof typeof ROLES]

/**
 * Minimale Session-Form, die wir schon jetzt durch die App reichen.
 * Wird in Schritt 5 (NextAuth) mit dem echten Session-Objekt zusammengeführt.
 */
export type SessionLike = {
  user?: {
    rollen?: Role[] | readonly Role[]
    name?: string | null
    email?: string | null
  }
} | null

/**
 * Prüft, ob eine Session mindestens eine der benötigten Rollen besitzt.
 * super_admin hat immer Zugriff.
 */
export function hasRole(
  session: SessionLike,
  role: Role | Role[],
): boolean {
  const rollen = session?.user?.rollen
  if (!rollen || rollen.length === 0) return false
  if (rollen.includes(ROLES.SUPER_ADMIN)) return true
  const required = Array.isArray(role) ? role : [role]
  return required.some((r) => rollen.includes(r))
}

/**
 * Varianten-Check: Benötigt mindestens eine beliebige Admin-Rolle.
 */
export function isAnyAdmin(session: SessionLike): boolean {
  return hasRole(session, [
    ROLES.SUPER_ADMIN,
    ROLES.ADMIN_EVENT,
    ROLES.ADMIN_FINANZEN,
    ROLES.ADMIN_SCHAUSPIELER,
  ])
}
