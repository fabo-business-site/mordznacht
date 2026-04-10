/**
 * Route-Schutz gemäss Projektbrief Abschnitt 7.
 *
 * Läuft im Edge-Runtime und verwendet nur die edge-safe authConfig.
 * Die Autorisierungs-Logik (welche Rolle darf welche Route) steckt im
 * `authorized`-Callback in auth.config.ts.
 */

import NextAuth from 'next-auth'
import { authConfig } from './auth.config'

export const { auth: middleware } = NextAuth(authConfig)

export const config = {
  /**
   * Alle Routen ausser Next.js-Internals, statischen Assets und Public
   * Metadata-Dateien. Die eigentliche Filterung nach Rolle erfolgt im
   * `authorized`-Callback — hier nur Performance-Ausnahmen.
   */
  matcher: [
    '/((?!api/auth|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|icon-.*|apple-touch-icon.*|og-.*).*)',
  ],
}
