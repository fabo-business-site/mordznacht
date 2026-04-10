import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { SchauspielerSidebar } from '@/components/layout/SchauspielerSidebar'
import { hasRole, ROLES } from '@/lib/auth/roles'

/**
 * Layout für /schauspieler/*.
 *
 * Sicherheit:
 *   - Keine Session → /login mit callbackUrl
 *   - Session ohne SCHAUSPIELER (bzw. SUPER_ADMIN) → Redirect /
 *
 * Die Seiten selbst benutzen {@link getMeinSchauspieler}, um den
 * verlinkten Schauspieler-Record zu laden.
 */
export default async function SchauspielerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session?.user) {
    redirect('/login?callbackUrl=/schauspieler')
  }
  if (!hasRole(session, [ROLES.SCHAUSPIELER])) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-admin-bg text-foreground lg:flex">
      <SchauspielerSidebar
        rollen={session.user.rollen}
        userName={session.user.name ?? session.user.email ?? undefined}
      />
      <main className="flex-1 lg:min-w-0">{children}</main>
    </div>
  )
}
