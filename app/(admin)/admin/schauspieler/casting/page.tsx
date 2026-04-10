import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getKommendeEvents, type Event } from '@/lib/airtable/events'

export const metadata: Metadata = {
  title: 'Casting — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * Read-only Casting-Übersicht: zeigt alle kommenden Events mit dem
 * Hinweis, dass die Besetzung in Airtable (Event_Besetzung) gepflegt wird.
 *
 * Vollständige Event_Besetzung-Verwaltung (Drag&Drop Rollen-Zuweisung) ist
 * für einen späteren Ausbau vorgesehen — der Schauspieler-Manager braucht
 * primär einen Überblick, um die Kommunikation mit dem Ensemble zu steuern.
 */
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

export default async function AdminCastingPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  let events: Event[] = []
  let loadError: string | null = null
  try {
    events = await getKommendeEvents()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Events konnten nicht geladen werden.'
  }

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
        Casting
      </Heading>
      <Divider className="my-8" align="left" />

      <div className="mb-6 rounded-sm border border-bordeaux-light/15 bg-gold/5 p-4 font-sans text-sm text-foreground/70">
        Die detaillierte Event-Besetzung (welcher Schauspieler spielt welche
        Rolle) wird aktuell direkt in Airtable in der Tabelle{' '}
        <code className="text-bordeaux-light">Event_Besetzung</code> gepflegt. Diese
        Übersicht zeigt alle kommenden Events für die Planung.
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : events.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Keine kommenden Events auf dem Spielplan.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((e) => (
            <div
              key={e.id}
              className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-serif text-lg text-foreground">
                    {e.name || '(ohne Name)'}
                  </div>
                  <div className="mt-1 font-sans text-sm text-foreground/70">
                    {fmtDatum(e.datum)}
                    {e.uhrzeit ? ` · ${e.uhrzeit}` : ''}
                  </div>
                  {e.stueckName ? (
                    <div className="font-sans text-xs text-foreground/50">
                      Stück: {e.stueckName}
                    </div>
                  ) : null}
                </div>
                <span className="inline-block rounded-sm border border-bordeaux-light/30 bg-gold/5 px-2 py-0.5 font-sans text-xs uppercase tracking-wider text-bordeaux-light">
                  {e.status}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-bordeaux-light/10 pt-3">
                <span className="font-sans text-xs text-foreground/50">
                  Restaurant: {e.restaurantName ?? '—'}
                </span>
                <Link
                  href={`/admin/events/${e.id}`}
                  className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
                >
                  Event öffnen →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </Container>
  )
}
