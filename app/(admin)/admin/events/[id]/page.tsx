import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { EventForm } from '@/components/admin/EventForm'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getEventById } from '@/lib/airtable/events'
import { getAlleRestaurantsAdmin } from '@/lib/airtable/restaurants'
import { EventKapazitaetPanel } from '@/components/admin/EventKapazitaetPanel'
import { EventAbsagenButton } from '@/components/admin/EventAbsagenButton'

export const metadata: Metadata = {
  title: 'Event bearbeiten — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function toDateInput(d: Date | null): string {
  if (!d) return ''
  // Wir wollen das Datum in Europe/Zurich darstellen. Für den <input type=date>
  // reicht YYYY-MM-DD; der Airtable-Wert ist bereits ein ISO-Date.
  const year = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default async function AdminEventEditPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  const event = await getEventById(params.id)
  if (!event) notFound()

  const allRestaurants = await getAlleRestaurantsAdmin().catch(() => [])
  const restaurants = allRestaurants
    .filter((r) => r.aktiv || r.id === event.restaurantId)
    .map((r) => ({ id: r.id, name: r.name, ort: r.ort }))
  const linkedRestaurantName =
    allRestaurants.find((r) => r.id === event.restaurantId)?.name ?? null

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href="/admin/events"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zur Übersicht
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Heading as="h1" size="lg" eyebrow="Eventmanager">
            {event.name || 'Event bearbeiten'}
          </Heading>
          {linkedRestaurantName ? (
            <p className="mt-2 font-sans text-sm text-foreground/60">
              Verknüpfte Spielstätte: <span className="text-bordeaux-light">{linkedRestaurantName}</span>
            </p>
          ) : null}
        </div>
        <Link
          href={`/admin/events/${event.id}/warteliste`}
          className="inline-flex min-h-[40px] items-center rounded-sm border border-bordeaux-light/40 px-4 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/10"
        >
          Warteliste
        </Link>
      </div>
      <Divider className="my-8" align="left" />

      <EventKapazitaetPanel
        kontingentGesamt={event.kontingentGesamt}
        kontingentVerfuegbar={event.kontingentVerfuegbar}
        mindestBelegung={event.mindestBelegung}
        status={event.status}
        datum={event.datum}
      />

      {event.status !== 'Abgesagt' && event.status !== 'Archiv' ? (
        <div className="mt-6">
          <EventAbsagenButton eventId={event.id} eventName={event.name} />
        </div>
      ) : null}

      <Divider className="my-8" align="left" />

      <EventForm
        mode="edit"
        eventId={event.id}
        restaurants={restaurants}
        initial={{
          name: event.name,
          datum: toDateInput(event.datum),
          uhrzeit: event.uhrzeit ?? '',
          einlass: event.einlass ?? '',
          preisProPerson: event.preisProPerson,
          kontingentGesamt: event.kontingentGesamt,
          kontingentVerfuegbar: event.kontingentVerfuegbar,
          mindestBelegung: event.mindestBelegung,
          status: event.status,
          schiffEvent: event.schiffEvent,
          stornofristStunden: event.stornofristStunden,
          notizen: event.notizen ?? '',
          restaurantId: event.restaurantId,
        }}
      />
    </Container>
  )
}
