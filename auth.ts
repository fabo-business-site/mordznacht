/**
 * Haupt-NextAuth-Entry.
 *
 * Importiert die Edge-kompatible authConfig und ergänzt den
 * Credentials-Provider (bcrypt braucht Node-Runtime). Exportiert:
 *
 *   - auth:    zum Abrufen der Session in Server Components / API-Routes
 *   - signIn:  Server-Action, auch aus dem LoginForm via use()
 *   - signOut: Server-Action für den Logout
 *   - handlers: GET + POST für app/api/auth/[...nextauth]/route.ts
 */

import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { z } from 'zod'
import { authConfig } from './auth.config'
import { verifyPassword } from './lib/auth/password'
import { getUserByEmail, touchLastLogin } from './lib/auth/users'

const loginSchema = z.object({
  email: z.string().email('Ungültige E-Mail-Adresse'),
  password: z.string().min(1, 'Passwort erforderlich'),
})

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      name: 'Email & Passwort',
      credentials: {
        email: { label: 'E-Mail', type: 'email' },
        password: { label: 'Passwort', type: 'password' },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials)
        if (!parsed.success) return null

        try {
          const user = await getUserByEmail(parsed.data.email)
          if (!user || !user.aktiv || !user.passwordHash) return null

          const valid = await verifyPassword(
            parsed.data.password,
            user.passwordHash,
          )
          if (!valid) return null

          // Brief Abschnitt 5: Users.LetzterLogin wird nach Login aktualisiert
          touchLastLogin(user.id).catch(() => {
            /* stiller Fehler, Login hängt davon nicht ab */
          })

          return {
            id: user.id,
            email: user.email,
            name: user.name ?? undefined,
            rollen: user.rollen,
          }
        } catch (error) {
          // Solange der Airtable-Layer (Schritt 7) fehlt, landet jeder
          // Credentials-Login hier. Wir geben null zurück, damit NextAuth
          // eine saubere "Login fehlgeschlagen"-Meldung zeigt statt einer
          // 500er-Exception.
          console.warn('[auth] Credentials authorize failed:', error)
          return null
        }
      },
    }),
  ],
})
