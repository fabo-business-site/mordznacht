import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { NoLinkNotice } from '@/components/schauspieler/NoLinkNotice'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import { getBesetzungenFuerSchauspieler } from '@/lib/airtable/besetzung'
import { getEventById, type Event } from '@/lib/airtable/events'

export const metadata: Metadata = {
  title: 'Meine Events — Bühne',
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

export default async function MeineEventsPage() {
  const me = await getMeinSchauspieler()
  if (me.kind === 'no-session') redirect('/login?callbackUrl=/schauspieler/events')
  if (me.kind === 'forbidden') redirect('/')
  if (me.kind === 'no-link') return <NoLinkNotice />

  const besetzungen = await getBesetzungenFuerSchauspieler(me.schauspieler.id).catch(
    () => [],
  )

  // Pro Besetzung alle verlinkten Events laden (meist genau einer)
  const eventIds = new Set<string>()
  for (const b of besetzungen) b.eventIds.forEach((id) => eventIds.add(id))
  const events = await Promise.all(
    Array.from(eventIds).map((id) => getEventById(id).catch(() => null)),
  )
  const eventMap = new Map<string, Event>()
  for (const e of events) if (e) eventMap.set(e.id, e)

  // Besetzungen nach Event-Datum sortieren (aufsteigend)
  const rows = besetzungen
    .map((b) => {
      const eventId = b.eventIds[0] ?? null
      const event = eventId ? eventMap.get(eventId) : undefined
      return {
        besId: b.id,
        label: b.label,
        notizen: b.notizen,
        event: event ?? null,
      }
    })
    .sort((a, b) => {
      const ta = a.event?.datum?.getTime() ?? 0
      const tb = b.event?.datum?.getTime() ?? 0
      return ta - tb
    })

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Meine Events
      </Heading>
      <Divider className="my-8" align="left" />

      {rows.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Du bist aktuell in keinem Event besetzt.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li
              key={r.besId}
              className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4 font-sans text-sm"
            >
              <div className="font-display text-lg text-foreground">
                {r.event?.name ?? r.label ?? 'Event'}
              </div>
              <div className="mt-1 text-xs text-foreground/60">
                {fmtDatum(r.event?.datum ?? null)}
                {r.event?.uhrzeit ? ` · ${r.event.uhrzeit}` : ''}
                {r.event?.restaurantName ? ` · ${r.event.restaurantName}` : ''}
              </div>
              {r.label ? (
                <div className="mt-2 text-foreground/80">
                  Rolle: <span className="text-bordeaux-light">{r.label}</span>
                </div>
              ) : null}
              {r.notizen ? (
                <div className="mt-2 whitespace-pre-wrap text-xs text-foreground/70">
                  {r.notizen}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}
