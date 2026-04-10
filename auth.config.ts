/**
 * Edge-kompatible NextAuth-Konfiguration.
 *
 * Wird von middleware.ts verwendet (Edge Runtime). Darf nichts importieren,
 * was nur in Node läuft (kein bcryptjs, kein Airtable-SDK, keine fs-Zugriffe).
 *
 * OAuth-Provider sind hier definiert, aber der Credentials-Provider und
 * alle DB-Zugriffe leben in auth.ts.
 */

import type { NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'
import Facebook from 'next-auth/providers/facebook'
import Resend from 'next-auth/providers/resend'
import type { Role } from '@/lib/auth/roles'

/**
 * Provider die im Edge-Runtime sicher geladen werden können.
 * Credentials kommt erst in auth.ts dazu.
 *
 * Jeder Provider ist bedingt aktiv: fehlende Env-Vars → Provider wird
 * nicht registriert, statt beim Build zu crashen. Das ist wichtig für
 * den initialen Deploy bevor alle OAuth-Credentials hinterlegt sind.
 */
const providers: NextAuthConfig['providers'] = []

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  )
}

if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
  providers.push(
    Facebook({
      clientId: process.env.FACEBOOK_CLIENT_ID,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
    }),
  )
}

if (process.env.RESEND_API_KEY) {
  providers.push(
    Resend({
      apiKey: process.env.RESEND_API_KEY,
      from: process.env.EMAIL_FROM ?? 'noreply@mordznacht.com',
    }),
  )
}

export const authConfig = {
  providers,
  pages: {
    signIn: '/login',
    signOut: '/login',
    error: '/login',
    verifyRequest: '/login/verify',
    newUser: '/registrieren/willkommen',
  },
  session: { strategy: 'jwt' },
  callbacks: {
    /**
     * Middleware-Autorisierung. Wird aus middleware.ts über authorized
     * aufgerufen — gibt true/false zurück um Requests zu erlauben oder
     * auf /login umzuleiten.
     */
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname
      const user = auth?.user
      const rollen: Role[] = (user?.rollen as Role[] | undefined) ?? []
      const hasAny = (needed: Role[]) =>
        rollen.includes('super_admin') || needed.some((r) => rollen.includes(r))

      // /admin/users/* — nur super_admin
      if (path.startsWith('/admin/users')) {
        return rollen.includes('super_admin')
      }
      // /admin/events/* — super_admin oder admin_event
      if (path.startsWith('/admin/events')) {
        return hasAny(['admin_event'])
      }
      // /admin/finanzen/* — super_admin oder admin_finanzen
      if (path.startsWith('/admin/finanzen')) {
        return hasAny(['admin_finanzen'])
      }
      // /admin/schauspieler/* — super_admin oder admin_schauspieler
      if (path.startsWith('/admin/schauspieler')) {
        return hasAny(['admin_schauspieler'])
      }
      // /admin/cms/* — super_admin oder admin_event (aus CMS-Zusatz)
      if (path.startsWith('/admin/cms')) {
        return hasAny(['admin_event'])
      }
      // /admin (allgemein) — jede Admin-Rolle
      if (path.startsWith('/admin')) {
        return hasAny(['admin_event', 'admin_finanzen', 'admin_schauspieler'])
      }
      // /schauspieler/* — Rolle schauspieler (+ super_admin)
      if (path.startsWith('/schauspieler')) {
        return hasAny(['schauspieler'])
      }
      // /dashboard/* — jeder eingeloggte User
      if (path.startsWith('/dashboard')) {
        return !!user
      }
      // Alles andere öffentlich
      return true
    },

    /**
     * JWT-Callback: schreibt id und rollen beim Login in den Token,
     * sodass das Session-Callback sie später weiterreichen kann.
     */
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string | undefined
        token.rollen = (user as { rollen?: Role[] }).rollen ?? []
      }
      return token
    },

    /**
     * Session-Callback: übernimmt id und rollen aus dem JWT in das
     * Session-Objekt, das an die App ausgeliefert wird.
     */
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string | undefined) ?? ''
        session.user.rollen = (token.rollen as Role[] | undefined) ?? []
      }
      return session
    },
  },
} satisfies NextAuthConfig
