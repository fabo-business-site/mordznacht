import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleBuchungen, type Buchung } from '@/lib/airtable/buchungen'

export const metadata: Metadata = {
  title: 'Buchhaltung — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function fmtCHF(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

type MonatsZeile = {
  key: string
  label: string
  anzahl: number
  umsatz: number
  tickets: number
}

function gruppiereNachMonat(buchungen: Buchung[]): MonatsZeile[] {
  const map = new Map<string, MonatsZeile>()
  for (const b of buchungen) {
    if (b.status !== 'Bezahlt' || !b.buchungsdatum) continue
    const y = b.buchungsdatum.getUTCFullYear()
    const m = b.buchungsdatum.getUTCMonth() + 1
    const key = `${y}-${String(m).padStart(2, '0')}`
    const label = new Intl.DateTimeFormat('de-CH', {
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Zurich',
    }).format(b.buchungsdatum)
    const existing = map.get(key) ?? {
      key,
      label,
      anzahl: 0,
      umsatz: 0,
      tickets: 0,
    }
    existing.anzahl += 1
    existing.umsatz += b.endbetrag
    existing.tickets += b.anzahlTickets
    map.set(key, existing)
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key))
}

export default async function AdminBuchhaltungPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN])) {
    redirect('/admin')
  }

  let buchungen: Buchung[] = []
  let loadError: string | null = null
  try {
    buchungen = await getAlleBuchungen()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Buchungen konnten nicht geladen werden.'
  }

  const bezahlt = buchungen.filter((b) => b.status === 'Bezahlt')
  const reserviert = buchungen.filter((b) => b.status === 'Reserviert')
  const storniert = buchungen.filter((b) => b.status === 'Storniert')

  const umsatzGesamt = bezahlt.reduce((a, b) => a + b.endbetrag, 0)
  const offenGesamt = reserviert.reduce((a, b) => a + b.endbetrag, 0)

  const umsatzStripe = bezahlt
    .filter((b) => b.zahlungsmethode === 'stripe')
    .reduce((a, b) => a + b.endbetrag, 0)
  const umsatzLlb = bezahlt
    .filter((b) => b.zahlungsmethode === 'llb')
    .reduce((a, b) => a + b.endbetrag, 0)

  const gutscheinAbzugGesamt = bezahlt.reduce(
    (a, b) => a + b.gutscheinAbzug,
    0,
  )

  const monate = gruppiereNachMonat(buchungen)

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Finanzmanager">
        Buchhaltung
      </Heading>
      <Divider className="my-8" align="left" />

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-green-600/30 bg-green-900/10 p-5">
              <div className="font-sans text-xs uppercase tracking-wider text-green-300/70">
                Umsatz gesamt
              </div>
              <div className="mt-1 font-serif text-3xl text-green-300">
                {fmtCHF(umsatzGesamt)}
              </div>
              <div className="mt-1 font-sans text-xs text-foreground/50">
                {bezahlt.length} bezahlte Buchungen
              </div>
            </div>
            <div className="rounded-2xl border border-bordeaux-light/30 bg-gold/5 p-5">
              <div className="font-sans text-xs uppercase tracking-wider text-bordeaux-light/70">
                Offene Forderungen
              </div>
              <div className="mt-1 font-serif text-3xl text-bordeaux-light">
                {fmtCHF(offenGesamt)}
              </div>
              <div className="mt-1 font-sans text-xs text-foreground/50">
                {reserviert.length} Reservationen
              </div>
            </div>
            <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
              <div className="font-sans text-xs uppercase tracking-wider text-foreground/60">
                Stripe vs LLB
              </div>
              <div className="mt-1 space-y-1 font-sans text-sm text-foreground">
                <div className="flex justify-between">
                  <span className="text-foreground/70">Stripe</span>
                  <span>{fmtCHF(umsatzStripe)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-foreground/70">LLB</span>
                  <span>{fmtCHF(umsatzLlb)}</span>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
              <div className="font-sans text-xs uppercase tracking-wider text-foreground/60">
                Gutschein-Abzüge
              </div>
              <div className="mt-1 font-serif text-3xl text-foreground">
                {fmtCHF(gutscheinAbzugGesamt)}
              </div>
              <div className="mt-1 font-sans text-xs text-foreground/50">
                {storniert.length} Stornos
              </div>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-between">
            <h2 className="font-serif text-xl text-foreground">
              Umsatz nach Monat
            </h2>
            <Link
              href="/admin/finanzen/berichte"
              className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
            >
              Berichte & Export →
            </Link>
          </div>

          {monate.length === 0 ? (
            <p className="mt-4 font-sans text-sm text-foreground/60">
              Noch keine bezahlten Buchungen.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
              <table className="w-full min-w-[520px] text-left font-sans text-sm">
                <thead className="border-b border-bordeaux-light/15 text-xs uppercase tracking-wider text-foreground/60">
                  <tr>
                    <th className="px-4 py-3">Monat</th>
                    <th className="px-4 py-3 text-right">Buchungen</th>
                    <th className="px-4 py-3 text-right">Tickets</th>
                    <th className="px-4 py-3 text-right">Umsatz</th>
                  </tr>
                </thead>
                <tbody>
                  {monate.map((m) => (
                    <tr
                      key={m.key}
                      className="border-b border-bordeaux-light/10 last:border-0"
                    >
                      <td className="px-4 py-3 capitalize text-foreground">
                        {m.label}
                      </td>
                      <td className="px-4 py-3 text-right text-foreground/80">
                        {m.anzahl}
                      </td>
                      <td className="px-4 py-3 text-right text-foreground/80">
                        {m.tickets}
                      </td>
                      <td className="px-4 py-3 text-right text-bordeaux-light">
                        {fmtCHF(m.umsatz)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </Container>
  )
}
