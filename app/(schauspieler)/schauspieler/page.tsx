import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { NoLinkNotice } from '@/components/schauspieler/NoLinkNotice'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import { getOffeneUmfragen } from '@/lib/airtable/umfragen'
import {
  getAlleProben,
  getBestaetigungenFuerSchauspieler,
} from '@/lib/airtable/proben'
import { getBesetzungenFuerSchauspieler } from '@/lib/airtable/besetzung'

export const metadata: Metadata = {
  title: 'Bühne — Dashboard',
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

export default async function SchauspielerDashboardPage() {
  const me = await getMeinSchauspieler()
  if (me.kind === 'no-session') redirect('/login?callbackUrl=/schauspieler')
  if (me.kind === 'forbidden') redirect('/')
  if (me.kind === 'no-link') return <NoLinkNotice />

  const { schauspieler } = me

  // Parallele Ladung aller Dashboard-Daten
  const [offeneUmfragen, alleProben, bestaetigungen, besetzungen] =
    await Promise.all([
      getOffeneUmfragen().catch(() => []),
      getAlleProben({ zukunftNur: true }).catch(() => []),
      getBestaetigungenFuerSchauspieler(schauspieler.id).catch(() => []),
      getBesetzungenFuerSchauspieler(schauspieler.id).catch(() => []),
    ])

  const naechsteProben = alleProben.slice(0, 3)
  const offenProben = alleProben.filter(
    (p) => !bestaetigungen.some((b) => b.probeId === p.id),
  )
  const anzahlEvents = besetzungen.length

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Hallo, {schauspieler.vorname || schauspieler.nachname || 'Ensemble'}
      </Heading>
      <Divider className="my-8" align="left" />

      {/* KPI-Kacheln */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Offene Umfragen"
          value={offeneUmfragen.length.toString()}
          href="/schauspieler/verfuegbarkeit"
        />
        <KpiCard
          label="Unbestätigte Proben"
          value={offenProben.length.toString()}
          href="/schauspieler/proben"
        />
        <KpiCard
          label="Meine Events"
          value={anzahlEvents.toString()}
          href="/schauspieler/events"
        />
      </div>

      {/* Nächste Proben */}
      <section className="mt-10">
        <h2 className="mb-3 font-display text-xl text-foreground">
          Nächste Proben
        </h2>
        {naechsteProben.length === 0 ? (
          <p className="font-sans text-sm text-foreground/60">
            Keine kommenden Proben geplant.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {naechsteProben.map((p) => {
              const best = bestaetigungen.find((b) => b.probeId === p.id)
              return (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-sm border border-bordeaux-light/15 bg-[#0c0c0c] px-4 py-3 font-sans text-sm"
                >
                  <div>
                    <div className="text-foreground">{p.titel || 'Probe'}</div>
                    <div className="text-xs text-foreground/50">
                      {fmtDatum(p.datum)}
                      {p.uhrzeit ? ` · ${p.uhrzeit}` : ''}
                      {p.ort ? ` · ${p.ort}` : ''}
                    </div>
                  </div>
                  <span
                    className={`rounded-sm border px-2 py-0.5 text-xs uppercase tracking-wider ${
                      best?.status === 'dabei'
                        ? 'border-green-600/40 bg-green-900/20 text-green-300'
                        : best?.status === 'verhindert'
                          ? 'border-bordeaux-light/40 bg-bordeaux/10 text-bordeaux-light'
                          : 'border-foreground/20 bg-foreground/5 text-foreground/50'
                    }`}
                  >
                    {best?.status === 'dabei'
                      ? '✓ Dabei'
                      : best?.status === 'verhindert'
                        ? '✗ Verhindert'
                        : 'Offen'}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </Container>
  )
}

function KpiCard({
  label,
  value,
  href,
}: {
  label: string
  value: string
  href: string
}) {
  return (
    <Link
      href={href}
      className="block rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5 transition hover:border-bordeaux-light/40"
    >
      <div className="font-sans text-xs uppercase tracking-wider text-foreground/60">
        {label}
      </div>
      <div className="mt-2 font-display text-3xl text-foreground">{value}</div>
    </Link>
  )
}
