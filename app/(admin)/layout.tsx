import { AdminSidebar } from '@/components/layout/AdminSidebar'

/**
 * Layout für alle /admin/* Seiten.
 * Die Sidebar filtert sich anhand der User-Rollen selbst.
 * In Schritt 5 bekommt dieses Layout die echte NextAuth-Session und reicht
 * rollen + userName an die Sidebar weiter; aktuell Platzhalter.
 */
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-admin-bg text-foreground lg:flex">
      <AdminSidebar />
      <main className="flex-1 lg:min-w-0">{children}</main>
    </div>
  )
}
