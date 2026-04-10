import { ROLES, type Role } from '@/lib/auth/roles'

export type NavItem = {
  label: string
  href: string
  /** Wenn gesetzt, wird der Eintrag nur angezeigt wenn der User eine dieser Rollen hat (super_admin sieht alles). */
  requiresRole?: Role[]
  /** Optionales kleines Badge (z.B. "Bald") — wird im Header/Mobile-Menu dezent gerendert. */
  badge?: string
}

/**
 * Öffentliche Navigation — sichtbar für alle Besucher.
 * Reihenfolge gemäss Projektbrief Abschnitt 6 + FAQ aus CMS-Zusatz +
 * Shop-Platzhalter aus Ticketing-Zusatz.
 */
export const publicNav: NavItem[] = [
  { label: 'Stücke', href: '/stuecke' },
  { label: 'Tickets', href: '/tickets' },
  { label: 'Gutscheine', href: '/gutscheine' },
  { label: 'Shop', href: '/shop', badge: 'Bald' },
  { label: 'Team', href: '/team' },
  { label: 'Fotos', href: '/fotos' },
  { label: 'News', href: '/news' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Kontakt', href: '/kontakt' },
]

/**
 * Admin-Navigation — sichtbar abhängig von der/den Rolle(n).
 * Die Filterung übernimmt {@link filterNavByRoles}. super_admin sieht alles.
 */
export const adminNav: NavItem[] = [
  // Super-Admin & jede Admin-Rolle
  {
    label: 'Übersicht',
    href: '/admin',
    requiresRole: [
      ROLES.SUPER_ADMIN,
      ROLES.ADMIN_EVENT,
      ROLES.ADMIN_FINANZEN,
      ROLES.ADMIN_SCHAUSPIELER,
    ],
  },
  // Eventmanager
  {
    label: 'Events',
    href: '/admin/events',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT],
  },
  {
    label: 'Restaurants',
    href: '/admin/restaurants',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT],
  },
  {
    label: 'Medien',
    href: '/admin/medien',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT],
  },
  // Scanner / Einlass
  {
    label: 'Scanner',
    href: '/admin/scanner',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT],
  },
  // CMS (aus CMS-Zusatz) — super_admin + admin_event
  {
    label: 'CMS',
    href: '/admin/cms',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT],
  },
  // Finanzmanager
  {
    label: 'Buchhaltung',
    href: '/admin/finanzen/buchhaltung',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN],
  },
  {
    label: 'Buchungen',
    href: '/admin/finanzen/buchungen',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN],
  },
  {
    label: 'Berichte',
    href: '/admin/finanzen/berichte',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN],
  },
  // Schauspieler-Manager
  {
    label: 'Ensemble',
    href: '/admin/schauspieler/ensemble',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER],
  },
  {
    label: 'Umfragen',
    href: '/admin/schauspieler/umfragen',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER],
  },
  {
    label: 'Proben',
    href: '/admin/schauspieler/proben',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER],
  },
  {
    label: 'Casting',
    href: '/admin/schauspieler/casting',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER],
  },
  {
    label: 'Kalender',
    href: '/admin/schauspieler/kalender',
    requiresRole: [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER],
  },
  // Nur super_admin
  {
    label: 'Users',
    href: '/admin/users',
    requiresRole: [ROLES.SUPER_ADMIN],
  },
  {
    label: 'Einstellungen',
    href: '/admin/einstellungen',
    requiresRole: [ROLES.SUPER_ADMIN],
  },
]

/**
 * Schauspieler-Navigation (eigenes Dashboard).
 */
export const schauspielerNav: NavItem[] = [
  { label: 'Dashboard', href: '/schauspieler' },
  { label: 'Verfügbarkeit', href: '/schauspieler/verfuegbarkeit' },
  { label: 'Proben', href: '/schauspieler/proben' },
  { label: 'Meine Events', href: '/schauspieler/events' },
  { label: 'Team', href: '/schauspieler/team' },
  { label: 'Profil', href: '/schauspieler/profil' },
]

/**
 * Filtert Nav-Einträge auf Basis der User-Rollen.
 * Einträge ohne requiresRole werden immer angezeigt.
 */
export function filterNavByRoles(
  items: NavItem[],
  rollen: readonly Role[] | undefined,
): NavItem[] {
  if (!rollen || rollen.length === 0) {
    return items.filter((i) => !i.requiresRole)
  }
  const isSuper = rollen.includes(ROLES.SUPER_ADMIN)
  return items.filter((item) => {
    if (!item.requiresRole) return true
    if (isSuper) return true
    return item.requiresRole.some((r) => rollen.includes(r))
  })
}
