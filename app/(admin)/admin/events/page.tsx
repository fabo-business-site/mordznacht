import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { Button } from '@/components/ui/Button'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleEventsFuerAdmin, type Event } from '@/lib/airtable/events'
import { getRestaurantsMap } from '@/lib/airtable/restaurants'

export const metadata: Metadata = {
  title: 'Events — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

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

function fmtCHF(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }).format(n)
}

function statusBadge(status: Event['status']) {
  const toneMap: Record<Event['status'], string> = {
    Aktiv: 'border-green-600/40 bg-green-900/20 text-green-300',
    Ausverkauft: 'border-bordeaux-light/40 bg-gold/10 text-bordeaux-light',
    Gefaehrdet: 'border-bordeaux-light/60 bg-bordeaux/20 text-bordeaux-light',
    Abgesagt: 'border-bordeaux-light/40 bg-bordeaux/10 text-bordeaux-light',
    Archiv: 'border-foreground/20 bg-foreground/5 text-foreground/50',
  }
  return (
    <span
      className={`inline-block rounded-sm border px-2 py-0.5 font-sans text-xs uppercase tracking-wider ${toneMap[status]}`}
    >
      {status}
    </span>
  )
}

export default async function AdminEventsPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  let events: Event[] = []
  let restaurantMap = new Map<string, { name: string; ort: string | null }>()
  let loadError: string | null = null
  try {
    const [eventList, rMap] = await Promise.all([
      getAlleEventsFuerAdmin(),
      getRestaurantsMap().catch(() => new Map()),
    ])
    events = eventList
    restaurantMap = new Map(
      Array.from(rMap.entries()).map(([id, r]) => [
        id,
        { name: r.name, ort: r.ort },
      ]),
    )
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : 'Events konnten nicht geladen werden.'
  }

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading as="h1" size="lg" eyebrow="Eventmanager">
          Events
        </Heading>
        <Button href="/admin/events/neu" variant="primary">
          Neuer Event
        </Button>
      </div>
      <Divider className="my-8" align="left" />

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : events.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine Events vorhanden. Lege den ersten an.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
          <table className="w-full min-w-[720px] text-left font-sans text-sm">
            <thead className="border-b border-bordeaux-light/15 text-xs uppercase tracking-wider text-foreground/60">
              <tr>
                <th className="px-4 py-3">Datum</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Stück / Restaurant</th>
                <th className="px-4 py-3 text-right">Preis</th>
                <th className="px-4 py-3 text-right">Kontingent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr
                  key={e.id}
                  className="border-b border-bordeaux-light/10 last:border-0"
                >
                  <td className="px-4 py-3 text-foreground/80">
                    <div>{fmtDatum(e.datum)}</div>
                    {e.uhrzeit ? (
                      <div className="text-xs text-foreground/50">
                        {e.uhrzeit}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-foreground">{e.name || '—'}</td>
                  <td className="px-4 py-3 text-foreground/70">
                    <div>{e.stueckName ?? '—'}</div>
                    {(() => {
                      const linked = e.restaurantId
                        ? restaurantMap.get(e.restaurantId)
                        : null
                      const name = linked?.name ?? e.restaurantName
                      if (!name) return null
                      return (
                        <div className="text-xs text-foreground/50">
                          {name}
                          {linked?.ort ? ` · ${linked.ort}` : ''}
                        </div>
                      )
                    })()}
                  </td>
                  <td className="px-4 py-3 text-right text-foreground/80">
                    {fmtCHF(e.preisProPerson)}
                  </td>
                  <td className="px-4 py-3 text-right text-foreground/80">
                    <span className="text-foreground">
                      {e.kontingentVerfuegbar}
                    </span>
                    <span className="text-foreground/40">
                      {' '}
                      / {e.kontingentGesamt}
                    </span>
                  </td>
                  <td className="px-4 py-3">{statusBadge(e.status)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/events/${e.id}`}
                      className="text-bordeaux-light hover:underline"
                    >
                      Bearbeiten
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  )
}
