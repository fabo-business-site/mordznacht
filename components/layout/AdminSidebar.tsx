import { adminNav, filterNavByRoles } from '@/lib/nav/navigation'
import type { Role } from '@/lib/auth/roles'
import { AdminSidebarClient } from './AdminSidebarClient'

type AdminSidebarProps = {
  /**
   * Rollen des eingeloggten Users. Wird in Schritt 5 aus der NextAuth-Session
   * gefüllt; im Moment können wir es manuell setzen oder leer lassen.
   */
  rollen?: Role[]
  userName?: string
}

/**
 * Admin-Sidebar Shell — Server Component.
 * Filtert die Nav-Einträge auf Basis der User-Rollen und gibt die sichtbaren
 * Einträge an den Client-Teil (aktiver Link + Mobile-Toggle).
 */
export function AdminSidebar({ rollen, userName }: AdminSidebarProps) {
  const items = filterNavByRoles(adminNav, rollen)
  return (
    <AdminSidebarClient
      items={items}
      userName={userName}
      rollen={rollen ?? []}
    />
  )
}
