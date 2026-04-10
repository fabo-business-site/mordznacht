import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getAlleBuchungen,
  type Buchung,
  type BuchungStatus,
  type ZahlungsMethode,
} from '@/lib/airtable/buchungen'

export const metadata: Metadata = {
  title: 'Buchungen — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function fmtDatum(d: Date | null): string {
  if (!d) return '—'
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

function fmtCHF(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

function statusBadge(status: BuchungStatus) {
  const toneMap: Record<BuchungStatus, string> = {
    Reserviert: 'border-bordeaux-light/40 bg-gold/10 text-bordeaux-light',
    Bezahlt: 'border-green-600/40 bg-green-900/20 text-green-300',
    Storniert: 'border-bordeaux-light/40 bg-bordeaux/10 text-bordeaux-light',
    Abgelaufen: 'border-foreground/20 bg-foreground/5 text-foreground/50',
  }
  return (
    <span
      className={`inline-block rounded-sm border px-2 py-0.5 font-sans text-xs uppercase tracking-wider ${toneMap[status]}`}
    >
      {status}
    </span>
  )
}

function zahlungLabel(z: ZahlungsMethode | null) {
  if (!z) return '—'
  if (z === 'stripe') return 'Stripe'
  if (z === 'llb') return 'LLB'
  return z
}

const STATUS_WERTE: (BuchungStatus | 'Alle')[] = [
  'Alle',
  'Reserviert',
  'Bezahlt',
  'Storniert',
  'Abgelaufen',
]
const ZAHLUNGS_WERTE: (ZahlungsMethode | 'Alle')[] = ['Alle', 'stripe', 'llb']

type SearchParams = {
  status?: string
  zahlung?: string
  von?: string
  bis?: string
  q?: string
}

export default async function AdminBuchungenPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN])) {
    redirect('/admin')
  }

  const statusParam = (
    STATUS_WERTE.includes(searchParams.status as BuchungStatus | 'Alle')
      ? searchParams.status
      : 'Alle'
  ) as BuchungStatus | 'Alle'
  const zahlungParam = (
    ZAHLUNGS_WERTE.includes(searchParams.zahlung as ZahlungsMethode | 'Alle')
      ? searchParams.zahlung
      : 'Alle'
  ) as ZahlungsMethode | 'Alle'

  let buchungen: Buchung[] = []
  let loadError: string | null = null
  try {
    buchungen = await getAlleBuchungen({
      status: statusParam,
      zahlungsmethode: zahlungParam,
      vonDatum: searchParams.von,
      bisDatum: searchParams.bis,
      suche: searchParams.q,
    })
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Buchungen konnten nicht geladen werden.'
  }

  const summe = buchungen
    .filter((b) => b.status === 'Bezahlt')
    .reduce((acc, b) => acc + b.endbetrag, 0)
  const offen = buchungen
    .filter((b) => b.status === 'Reserviert')
    .reduce((acc, b) => acc + b.endbetrag, 0)

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Finanzmanager">
        Buchungen
      </Heading>
      <Divider className="my-8" align="left" />

      <form
        method="get"
        className="mb-8 grid gap-4 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4 sm:p-6 md:grid-cols-5"
      >
        <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
          Status
          <select
            name="status"
            defaultValue={statusParam}
            className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
          >
            {STATUS_WERTE.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
          Zahlung
          <select
            name="zahlung"
            defaultValue={zahlungParam}
            className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
          >
            {ZAHLUNGS_WERTE.map((z) => (
              <option key={z} value={z}>
                {z === 'Alle' ? 'Alle' : zahlungLabel(z as ZahlungsMethode)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
          Von
          <input
            type="date"
            name="von"
            defaultValue={searchParams.von ?? ''}
            className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
          />
        </label>
        <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
          Bis
          <input
            type="date"
            name="bis"
            defaultValue={searchParams.bis ?? ''}
            className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
          />
        </label>
        <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
          Suche
          <input
            type="text"
            name="q"
            defaultValue={searchParams.q ?? ''}
            placeholder="Email, Event, Nr"
            className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground placeholder:text-foreground/40"
          />
        </label>
        <div className="md:col-span-5">
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/40 bg-gold/10 px-6 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:bg-gold/20"
          >
            Filter anwenden
          </button>
          <Link
            href="/admin/finanzen/buchungen"
            className="ml-3 font-sans text-xs uppercase tracking-[0.2em] text-foreground/60 hover:text-foreground"
          >
            Zurücksetzen
          </Link>
        </div>
      </form>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4">
          <div className="font-sans text-xs uppercase tracking-wider text-foreground/60">
            Treffer
          </div>
          <div className="mt-1 font-serif text-2xl text-foreground">
            {buchungen.length}
          </div>
        </div>
        <div className="rounded-2xl border border-green-600/30 bg-green-900/10 p-4">
          <div className="font-sans text-xs uppercase tracking-wider text-green-300/70">
            Umsatz (Bezahlt)
          </div>
          <div className="mt-1 font-serif text-2xl text-green-300">
            {fmtCHF(summe)}
          </div>
        </div>
        <div className="rounded-2xl border border-bordeaux-light/30 bg-gold/5 p-4">
          <div className="font-sans text-xs uppercase tracking-wider text-bordeaux-light/70">
            Offen (Reserviert)
          </div>
          <div className="mt-1 font-serif text-2xl text-bordeaux-light">
            {fmtCHF(offen)}
          </div>
        </div>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : buchungen.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Keine Buchungen für diese Filter-Kombination.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
          <table className="w-full min-w-[820px] text-left font-sans text-sm">
            <thead className="border-b border-bordeaux-light/15 text-xs uppercase tracking-wider text-foreground/60">
              <tr>
                <th className="px-4 py-3">Nr</th>
                <th className="px-4 py-3">Datum</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Kunde</th>
                <th className="px-4 py-3 text-right">Tickets</th>
                <th className="px-4 py-3 text-right">Endbetrag</th>
                <th className="px-4 py-3">Zahlung</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {buchungen.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-bordeaux-light/10 last:border-0 hover:bg-gold/5"
                >
                  <td className="px-4 py-3 font-mono text-xs text-foreground/80">
                    <Link
                      href={`/admin/finanzen/buchungen/${b.id}`}
                      className="text-bordeaux-light hover:underline"
                    >
                      #{b.buchungsnummer ?? '—'}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-foreground/70">
                    {fmtDatum(b.buchungsdatum)}
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {b.eventName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-foreground/80">
                    {b.kundeEmail ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-foreground/80">
                    {b.anzahlTickets}
                  </td>
                  <td className="px-4 py-3 text-right text-foreground">
                    {fmtCHF(b.endbetrag)}
                  </td>
                  <td className="px-4 py-3 text-foreground/70">
                    {zahlungLabel(b.zahlungsmethode)}
                  </td>
                  <td className="px-4 py-3">{statusBadge(b.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  )
}
