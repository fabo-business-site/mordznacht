import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleEventsFuerAdmin, type Event } from '@/lib/airtable/events'
import { ScannerClient } from '@/components/admin/ScannerClient'

export const metadata: Metadata = {
  title: 'Scanner / Einlass — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

function fmtDatum(d: Date | null): string {
  if (!d) return '—'
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export default async function AdminScannerPage() {
  const session = await auth()
  if (!hasRole(session, ALLOWED_ROLES)) {
    redirect('/admin')
  }

  // Wir laden die Events-Liste, damit die Crew am Einlass einen
  // "Erwarteter Event"-Filter setzen kann — falls ein Ticket zu einem
  // anderen Event gehört, wird im Validate-Response gewarnt.
  let events: Event[] = []
  try {
    const all = await getAlleEventsFuerAdmin()
    // Nur aktive / heutige / zukünftige Events zeigen
    const heute = new Date()
    heute.setHours(0, 0, 0, 0)
    events = all
      .filter((e) => e.status === 'Aktiv' || e.status === 'Ausverkauft')
      .filter((e) => (e.datum ? e.datum.getTime() >= heute.getTime() : true))
      .slice(0, 20)
  } catch {
    events = []
  }

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Einlass">
        Scanner
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Scanne am Einlass die QR-Codes der Tickets oder gib den Token manuell
        ein. Jedes Ticket kann nur einmal entwertet werden. Wähle zuerst den
        erwarteten Event, damit bei einem falschen Ticket sofort gewarnt wird.
      </p>

      <ScannerClient
        events={events.map((e) => ({
          id: e.id,
          name: e.name,
          datum: fmtDatum(e.datum),
          uhrzeit: e.uhrzeit,
        }))}
      />
    </Container>
  )
}
