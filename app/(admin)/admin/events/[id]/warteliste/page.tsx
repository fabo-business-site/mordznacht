import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getEventById, getWartelisteByEvent } from '@/lib/airtable'

export const metadata: Metadata = {
  title: 'Warteliste — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const dateFmt = new Intl.DateTimeFormat('de-CH', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Zurich',
})

const STATUS_LABEL: Record<string, string> = {
  wartend: 'Wartend',
  benachrichtigt: 'Benachrichtigt',
  gebucht: 'Gebucht',
  abgelaufen: 'Abgelaufen',
}

const STATUS_COLOR: Record<string, string> = {
  wartend: 'text-foreground/80',
  benachrichtigt: 'text-bordeaux-light',
  gebucht: 'text-emerald-400',
  abgelaufen: 'text-foreground/40',
}

export default async function AdminWartelistePage({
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

  const eintraege = await getWartelisteByEvent(params.id).catch(() => [])
  const wartend = eintraege.filter((e) => e.status === 'wartend').length
  const benachrichtigt = eintraege.filter(
    (e) => e.status === 'benachrichtigt',
  ).length
  const gebucht = eintraege.filter((e) => e.status === 'gebucht').length

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href={`/admin/events/${params.id}`}
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zum Event
      </Link>
      <div className="mt-4">
        <Heading as="h1" size="lg" eyebrow="Warteliste">
          {event.name || 'Event'}
        </Heading>
        <p className="mt-3 font-sans text-sm text-foreground/70">
          {event.datum
            ? new Intl.DateTimeFormat('de-CH', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                timeZone: 'Europe/Zurich',
              }).format(event.datum)
            : 'Termin folgt'}
          {event.uhrzeit ? ` · ${event.uhrzeit} Uhr` : ''}
          {event.restaurantName ? ` · ${event.restaurantName}` : ''}
        </p>
      </div>

      <Divider />

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
          <div className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
            Gesamt
          </div>
          <div className="mt-2 font-serif text-3xl text-foreground">
            {eintraege.length}
          </div>
        </div>
        <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
          <div className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
            Wartend
          </div>
          <div className="mt-2 font-serif text-3xl text-foreground">
            {wartend}
          </div>
        </div>
        <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
          <div className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
            Benachrichtigt
          </div>
          <div className="mt-2 font-serif text-3xl text-foreground">
            {benachrichtigt}
          </div>
        </div>
        <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
          <div className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
            Gebucht
          </div>
          <div className="mt-2 font-serif text-3xl text-foreground">
            {gebucht}
          </div>
        </div>
      </div>

      <div className="mt-10">
        {eintraege.length === 0 ? (
          <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-8 text-center font-sans text-sm text-foreground/70">
            Für diesen Event steht niemand auf der Warteliste.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
            <table className="w-full min-w-[720px] font-sans text-sm">
              <thead className="border-b border-bordeaux-light/15 text-left text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">E-Mail / Telefon</th>
                  <th className="px-4 py-3 text-right">Tickets</th>
                  <th className="px-4 py-3">Eingetragen</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordeaux-light/10 text-foreground/85">
                {eintraege.map((e, idx) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 text-foreground/50">{idx + 1}</td>
                    <td className="px-4 py-3">
                      {e.vorname} {e.nachname}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={`mailto:${e.email}`}
                        className="block text-bordeaux-light hover:underline"
                      >
                        {e.email}
                      </a>
                      {e.telefon ? (
                        <span className="text-xs text-foreground/50">
                          {e.telefon}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right font-serif text-base">
                      {e.anzahlTickets}
                    </td>
                    <td className="px-4 py-3 text-foreground/70">
                      {e.eingetretenAm ? dateFmt.format(e.eingetretenAm) : '—'}
                    </td>
                    <td
                      className={`px-4 py-3 ${
                        STATUS_COLOR[e.status] ?? 'text-foreground/80'
                      }`}
                    >
                      {STATUS_LABEL[e.status] ?? e.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-8 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 font-sans text-xs leading-relaxed text-foreground/60">
        <strong className="text-foreground/80">Hinweis:</strong> Die
        Benachrichtigung der nächsten wartenden Person geschieht automatisch
        via n8n-Webhook <code>/api/warteliste/check</code>, sobald eine Buchung
        storniert wird oder neue Kapazität dazukommt.
      </div>
    </Container>
  )
}
