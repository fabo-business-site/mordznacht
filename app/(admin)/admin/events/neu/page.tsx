import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { EventForm } from '@/components/admin/EventForm'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleRestaurantsAdmin } from '@/lib/airtable/restaurants'

export const metadata: Metadata = {
  title: 'Neuer Event — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminEventNeuPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  const restaurants = (await getAlleRestaurantsAdmin().catch(() => []))
    .filter((r) => r.aktiv)
    .map((r) => ({ id: r.id, name: r.name, ort: r.ort }))

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href="/admin/events"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zur Übersicht
      </Link>
      <div className="mt-4">
        <Heading as="h1" size="lg" eyebrow="Eventmanager">
          Neuer Event
        </Heading>
      </div>
      <Divider className="my-8" align="left" />
      <EventForm mode="create" restaurants={restaurants} />
    </Container>
  )
}
