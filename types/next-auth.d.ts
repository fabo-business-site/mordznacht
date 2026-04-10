/**
 * Typ-Augmentation für NextAuth v5.
 *
 * Fügt unserem Session-User das Feld `rollen: Role[]` hinzu, damit
 * hasRole() und die Middleware typsicher damit arbeiten können.
 */

import type { DefaultSession } from 'next-auth'
import type { Role } from '@/lib/auth/roles'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      rollen: Role[]
    } & DefaultSession['user']
  }

  interface User {
    id?: string
    rollen?: Role[]
    passwordHash?: string | null
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string
    rollen?: Role[]
  }
}

export {}
