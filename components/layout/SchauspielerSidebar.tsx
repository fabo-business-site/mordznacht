import { schauspielerNav } from '@/lib/nav/navigation'
import type { Role } from '@/lib/auth/roles'
import { SchauspielerSidebarClient } from './SchauspielerSidebarClient'

type Props = {
  rollen?: Role[]
  userName?: string
}

/**
 * Sidebar-Shell für den /schauspieler-Bereich. Analog zu AdminSidebar,
 * aber mit schauspielerNav (Dashboard, Verfügbarkeit, Proben, etc.) und
 * dem Label "Bühne".
 */
export function SchauspielerSidebar({ rollen, userName }: Props) {
  return (
    <SchauspielerSidebarClient
      items={schauspielerNav}
      userName={userName}
      rollen={rollen ?? []}
    />
  )
}
