'use client'

import { SessionProvider } from 'next-auth/react'
import type { ReactNode } from 'react'

/**
 * Thin wrapper um NextAuth's SessionProvider. Wird im Root-Layout einmal
 * angezogen, damit Client-Components signIn/useSession etc. verwenden können.
 * Server Components greifen weiterhin direkt über `auth()` auf die Session zu.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}
