import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { BuchungActions } from '@/components/admin/BuchungActions'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getBuchungById,
  parseKundenName,
  type BuchungStatus,
} from '@/lib/airtable/buchungen'

export const metadata: Metadata = {
  title: 'Buchung — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function fmtDatum(d: Date | null, withTime = false): string {
  if (!d) return '—'
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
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
      className={`inline-block rounded-sm border px-3 py-1 font-sans text-xs uppercase tracking-wider ${toneMap[status]}`}
    >
      {status}
    </span>
  )
}

function DataRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-bordeaux-light/10 py-3 last:border-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="w-48 flex-shrink-0 font-sans text-xs uppercase tracking-wider text-foreground/50">
        {label}
      </div>
      <div className="font-sans text-sm text-foreground/90">{value}</div>
    </div>
  )
}

export default async function AdminBuchungDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN])) {
    redirect('/admin')
  }

  const buchung = await getBuchungById(params.id)
  if (!buchung) notFound()

  const { vorname, nachname } = parseKundenName(
    buchung.notizen,
    buchung.kundeEmail,
  )
  const kundenName = `${vorname}${nachname ? ' ' + nachname : ''}`.trim()

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href="/admin/finanzen/buchungen"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zur Liste
      </Link>
      <div className="mt-4 flex items-center justify-between gap-4">
        <Heading as="h1" size="lg" eyebrow="Finanzmanager">
          Buchung #{buchung.buchungsnummer ?? '—'}
        </Heading>
        {statusBadge(buchung.status)}
      </div>
      <Divider className="my-8" align="left" />

      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6">
          <h2 className="font-serif text-xl text-foreground">Details</h2>
          <div className="mt-4">
            <DataRow label="Event" value={buchung.eventName ?? '—'} />
            <DataRow
              label="Buchungsdatum"
              value={fmtDatum(buchung.buchungsdatum)}
            />
            <DataRow label="Kunde" value={kundenName || '—'} />
            <DataRow
              label="E-Mail"
              value={
                buchung.kundeEmail ? (
                  <a
                    href={`mailto:${buchung.kundeEmail}`}
                    className="text-bordeaux-light hover:underline"
                  >
                    {buchung.kundeEmail}
                  </a>
                ) : (
                  '—'
                )
              }
            />
            <DataRow
              label="Tickets"
              value={`${buchung.anzahlTickets} × (${buchung.anzahlStandard} Standard / ${buchung.anzahlVegetarisch} Veggie / ${buchung.anzahlAllergie} Allergie)`}
            />
            {buchung.allergieNotizGesamt ? (
              <DataRow
                label="Allergie-Notiz"
                value={
                  <span className="whitespace-pre-wrap">
                    {buchung.allergieNotizGesamt}
                  </span>
                }
              />
            ) : null}
            <DataRow
              label="Gesamtpreis"
              value={fmtCHF(buchung.gesamtpreis)}
            />
            {buchung.gutscheinCode ? (
              <DataRow
                label="Gutschein"
                value={`${buchung.gutscheinCode} (− ${fmtCHF(buchung.gutscheinAbzug)})`}
              />
            ) : null}
            <DataRow
              label="Endbetrag"
              value={
                <span className="font-serif text-lg text-bordeaux-light">
                  {fmtCHF(buchung.endbetrag)}
                </span>
              }
            />
            <DataRow
              label="Zahlungsmethode"
              value={
                buchung.zahlungsmethode === 'stripe'
                  ? 'Stripe (Karte/TWINT)'
                  : buchung.zahlungsmethode === 'llb'
                    ? 'LLB (Banküberweisung)'
                    : '—'
              }
            />
            {buchung.status === 'Reserviert' && buchung.ablaufReservierung ? (
              <DataRow
                label="Ablauf Reservation"
                value={fmtDatum(buchung.ablaufReservierung, true)}
              />
            ) : null}
            {buchung.notizen ? (
              <DataRow
                label="Notizen"
                value={
                  <span className="whitespace-pre-wrap text-foreground/70">
                    {buchung.notizen}
                  </span>
                }
              />
            ) : null}
          </div>
        </div>

        <div>
          <BuchungActions
            buchungId={buchung.id}
            status={buchung.status}
            zahlungsmethode={buchung.zahlungsmethode}
          />
        </div>
      </div>
    </Container>
  )
}
