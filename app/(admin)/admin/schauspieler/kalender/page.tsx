import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getKommendeEvents } from '@/lib/airtable/events'
import { getAlleProben } from '@/lib/airtable/proben'

export const metadata: Metadata = {
  title: 'Kalender — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

type CalendarItem = {
  id: string
  datum: Date
  typ: 'event' | 'probe'
  titel: string
  subtitel: string | null
  ort: string | null
  uhrzeit: string | null
}

function fmtTag(d: Date): string {
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export default async function AdminKalenderPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  let items: CalendarItem[] = []
  let loadError: string | null = null
  try {
    const [events, proben] = await Promise.all([
      getKommendeEvents(),
      getAlleProben({ zukunftNur: true }),
    ])
    items = [
      ...events
        .filter((e) => e.datum)
        .map<CalendarItem>((e) => ({
          id: e.id,
          datum: e.datum!,
          typ: 'event',
          titel: e.name || '(ohne Name)',
          subtitel: e.stueckName ?? null,
          ort: e.restaurantName ?? null,
          uhrzeit: e.uhrzeit,
        })),
      ...proben
        .filter((p) => p.datum)
        .map<CalendarItem>((p) => ({
          id: p.id,
          datum: p.datum!,
          typ: 'probe',
          titel: p.titel || '(Probe ohne Titel)',
          subtitel: null,
          ort: p.ort,
          uhrzeit: p.uhrzeit,
        })),
    ].sort((a, b) => a.datum.getTime() - b.datum.getTime())
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Kalender konnte nicht geladen werden.'
  }

  const gruppen = new Map<string, CalendarItem[]>()
  for (const it of items) {
    const key = dayKey(it.datum)
    if (!gruppen.has(key)) gruppen.set(key, [])
    gruppen.get(key)!.push(it)
  }

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
        Kalender
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 font-sans text-sm text-foreground/60">
        Alle kommenden Termine (Events und Proben) chronologisch gruppiert.
      </p>

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : gruppen.size === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Keine kommenden Termine.
        </p>
      ) : (
        <div className="space-y-8">
          {[...gruppen.entries()].map(([key, tageItems]) => (
            <div key={key}>
              <h3 className="mb-3 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                {fmtTag(tageItems[0].datum)}
              </h3>
              <div className="space-y-3">
                {tageItems.map((it) => (
                  <div
                    key={`${it.typ}-${it.id}`}
                    className={`rounded-2xl border p-4 ${
                      it.typ === 'event'
                        ? 'border-bordeaux-light/25 bg-[#0c0c0c]'
                        : 'border-bordeaux-light/25 bg-[#0c0809]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-serif text-base text-foreground">
                          {it.titel}
                        </div>
                        {it.subtitel ? (
                          <div className="font-sans text-xs text-foreground/60">
                            {it.subtitel}
                          </div>
                        ) : null}
                        <div className="mt-1 font-sans text-xs text-foreground/50">
                          {it.uhrzeit ? `${it.uhrzeit} Uhr` : ''}
                          {it.uhrzeit && it.ort ? ' · ' : ''}
                          {it.ort ?? ''}
                        </div>
                      </div>
                      <span
                        className={`inline-block rounded-sm border px-2 py-0.5 font-sans text-xs uppercase tracking-wider ${
                          it.typ === 'event'
                            ? 'border-bordeaux-light/40 bg-gold/10 text-bordeaux-light'
                            : 'border-bordeaux-light/40 bg-bordeaux/10 text-bordeaux-light'
                        }`}
                      >
                        {it.typ === 'event' ? 'Event' : 'Probe'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Container>
  )
}
