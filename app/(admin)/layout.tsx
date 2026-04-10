import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { AdminSidebar } from '@/components/layout/AdminSidebar'
import { isAnyAdmin } from '@/lib/auth/roles'

/**
 * Layout für alle /admin/* Seiten.
 *
 * Sicherheits-Layer (zusätzlich zur Middleware):
 *   - Ohne Session → Redirect auf /login mit callbackUrl
 *   - Mit Session aber ohne Admin-Rolle → Redirect auf / (Startseite)
 *
 * Die Middleware filtert bereits auf Route-Ebene pro Bereich, aber dieser
 * Server-Component-Check ist die zweite Verteidigungslinie und versorgt
 * gleichzeitig die Sidebar mit echten Rollen-Daten.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login?callbackUrl=/admin')
  }
  if (!isAnyAdmin(session)) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-admin-bg text-foreground lg:flex">
      <AdminSidebar
        rollen={session.user.rollen}
        userName={session.user.name ?? session.user.email ?? undefined}
      />
      <main className="flex-1 lg:min-w-0">{children}</main>
    </div>
  )
}
