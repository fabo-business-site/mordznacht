import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { getBuchungById, getSeiteninhalt } from '@/lib/airtable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Buchungsbestätigung — Mord'Z'Nacht",
  robots: { index: false, follow: false },
}

type Params = { params: { id: string } }

function chf(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

export default async function CheckoutPendingPage({ params }: Params) {
  const buchung = await getBuchungById(params.id).catch(() => null)
  if (!buchung) notFound()

  const seiten = await getSeiteninhalt().catch(() => ({}) as Record<string, string>)
  const iban = seiten['llb_iban'] ?? 'CH00 0000 0000 0000 0000 0'
  const accountOwner = seiten['llb_kontoinhaber'] ?? "Mord'Z'Nacht"
  const referenz =
    buchung.buchungsnummer != null
      ? `MZN-${new Date().getFullYear()}-${String(buchung.buchungsnummer).padStart(4, '0')}`
      : buchung.id

  const istStripe = buchung.zahlungsmethode === 'stripe'

  return (
    <>
      <PageHero
        eyebrow="Buchung erhalten"
        titel={istStripe ? 'Fast geschafft' : 'Reservation aktiv'}
        lead={
          istStripe
            ? 'Schliesse deine Zahlung ab — du wirst gleich zu Stripe weitergeleitet, sobald der Karten-Checkout aktiviert ist.'
            : 'Deine Plätze sind reserviert. Überweise den Betrag auf das untenstehende Konto — sobald die Zahlung eingegangen ist, schicken wir dir die Tickets per Mail.'
        }
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8">
            <p className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
              Buchungsnummer
            </p>
            <p className="mt-1 font-serif text-2xl text-foreground">{referenz}</p>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2 font-sans text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Event
                </dt>
                <dd className="mt-1 text-foreground">{buchung.eventName ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Anzahl Tickets
                </dt>
                <dd className="mt-1 text-foreground">{buchung.anzahlTickets}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Gesamt
                </dt>
                <dd className="mt-1 text-foreground">{chf(buchung.gesamtpreis)}</dd>
              </div>
              {buchung.gutscheinAbzug > 0 ? (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-foreground/50">
                    Gutschein
                  </dt>
                  <dd className="mt-1 text-bordeaux-light">− {chf(buchung.gutscheinAbzug)}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Zu zahlen
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {chf(buchung.endbetrag)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Zahlungsmethode
                </dt>
                <dd className="mt-1 text-foreground">
                  {istStripe ? 'Karte (Stripe)' : 'Banküberweisung (LLB)'}
                </dd>
              </div>
            </dl>
          </div>

          {istStripe ? (
            <div className="mt-6 rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center">
              <h2 className="font-serif text-2xl text-bordeaux-light">
                Karten-Zahlung
              </h2>
              <p className="mt-3 font-sans text-sm leading-relaxed text-foreground/80">
                Der Stripe-Checkout wird im nächsten Schritt freigeschaltet.
                Bis dahin gilt deine Reservation für 30 Minuten — bitte
                kontaktiere uns für die finale Buchung.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button href="/kontakt" variant="primary">
                  Kontakt aufnehmen
                </Button>
                <Link
                  href="/tickets"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
                >
                  Zurück zum Spielplan
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8">
              <h2 className="font-serif text-2xl text-bordeaux-light">Zahlungsdaten</h2>
              <p className="mt-2 font-sans text-sm text-foreground/70">
                Bitte überweise den Betrag innerhalb von 5 Tagen unter
                Angabe der Referenznummer.
              </p>
              <dl className="mt-6 space-y-3 font-sans text-sm">
                <div className="flex items-start justify-between gap-4 border-b border-bordeaux-light/10 pb-2">
                  <dt className="text-foreground/60">Empfänger</dt>
                  <dd className="text-right text-foreground">
                    {accountOwner}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 border-b border-bordeaux-light/10 pb-2">
                  <dt className="text-foreground/60">IBAN</dt>
                  <dd className="text-right font-mono text-foreground">
                    {iban}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 border-b border-bordeaux-light/10 pb-2">
                  <dt className="text-foreground/60">Betrag</dt>
                  <dd className="text-right text-foreground">
                    {chf(buchung.endbetrag)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-foreground/60">Referenz</dt>
                  <dd className="text-right font-mono text-bordeaux-light">{referenz}</dd>
                </div>
              </dl>
              <p className="mt-6 font-sans text-xs leading-relaxed text-foreground/60">
                Sobald wir die Zahlung empfangen haben, schicken wir dir die
                Tickets als PDF an die hinterlegte E-Mail-Adresse. Bei Fragen
                erreichst du uns jederzeit über das{' '}
                <Link href="/kontakt" className="text-bordeaux-light hover:underline">
                  Kontaktformular
                </Link>
                .
              </p>
            </div>
          )}
        </Container>
      </Section>
    </>
  )
}
