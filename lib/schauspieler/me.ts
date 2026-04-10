/**
 * Hilfsfunktion "Wer bin ich?" für den Schauspieler-Bereich.
 *
 * Übersetzt eine NextAuth-Session (session.user.id = Users-Record-ID) in
 * den zugehörigen Schauspieler-Record. Alle Dashboard-Pages benutzen das,
 * um ihre Daten zu filtern.
 */

import type { Session } from 'next-auth'
import { auth } from '@/auth'
import {
  getSchauspielerByUserId,
  type Schauspieler,
} from '@/lib/airtable/schauspieler'
import { hasRole, ROLES } from '@/lib/auth/roles'

export type MeinSchauspielerResult =
  | { kind: 'ok'; session: Session; schauspieler: Schauspieler }
  | { kind: 'no-session' }
  | { kind: 'forbidden' }
  | { kind: 'no-link' }

/**
 * Lädt Session + den verlinkten Schauspieler.
 * Rückgabe-Varianten:
 *   - ok        : alles gut
 *   - no-session: nicht eingeloggt → Redirect /login
 *   - forbidden : kein Schauspieler-Recht → Redirect /
 *   - no-link   : Schauspieler-User ohne verlinkten Ensemble-Record
 *                 → spezielle Hinweisseite (kein Redirect, damit der User
 *                 weiss, dass der Admin das Linking nachholen muss)
 */
export async function getMeinSchauspieler(): Promise<MeinSchauspielerResult> {
  const session = (await auth()) as Session | null
  if (!session?.user) return { kind: 'no-session' }
  if (!hasRole(session, [ROLES.SCHAUSPIELER])) return { kind: 'forbidden' }

  const userId = session.user.id
  if (!userId) return { kind: 'no-link' }

  const schauspieler = await getSchauspielerByUserId(userId)
  if (!schauspieler) return { kind: 'no-link' }
  return { kind: 'ok', session, schauspieler }
}
