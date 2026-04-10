import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { getBuchungById } from '@/lib/airtable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Buchung erfolgreich — Mord'Z'Nacht",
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

export default async function CheckoutSuccessPage({ params }: Params) {
  const buchung = await getBuchungById(params.id).catch(() => null)
  if (!buchung) notFound()

  const referenz =
    buchung.buchungsnummer != null
      ? `MZN-${new Date().getFullYear()}-${String(buchung.buchungsnummer).padStart(4, '0')}`
      : buchung.id

  // Hinweis: Der Webhook setzt die Buchung auf "Bezahlt" — kann beim
  // ersten Aufruf der Seite noch unterwegs sein. Wir zeigen optimistisch,
  // dass die Buchung erfolgreich war.
  const istBezahlt = buchung.status === 'Bezahlt'

  return (
    <>
      <PageHero
        eyebrow="Vielen Dank"
        titel="Buchung bestätigt"
        lead={
          istBezahlt
            ? 'Deine Zahlung ist eingegangen — wir freuen uns auf dich.'
            : 'Wir verarbeiten deine Zahlung. Du erhältst die Tickets in den nächsten Minuten per Mail.'
        }
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center">
            <p className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
              Buchungsnummer
            </p>
            <p className="mt-1 font-serif text-3xl text-foreground">
              {referenz}
            </p>
            <dl className="mt-8 grid gap-4 text-left sm:grid-cols-2 font-sans text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Event
                </dt>
                <dd className="mt-1 text-foreground">
                  {buchung.eventName ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Anzahl Tickets
                </dt>
                <dd className="mt-1 text-foreground">
                  {buchung.anzahlTickets}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  Bezahlt
                </dt>
                <dd className="mt-1 text-foreground">{chf(buchung.endbetrag)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-foreground/50">
                  E-Mail
                </dt>
                <dd className="mt-1 text-foreground">
                  {buchung.kundeEmail ?? '—'}
                </dd>
              </div>
            </dl>
            <p className="mt-8 font-sans text-sm leading-relaxed text-foreground/70">
              Eine Bestätigung mit deinen Tickets als PDF haben wir an deine
              E-Mail-Adresse gesendet. Sollte sie nicht ankommen, prüfe bitte
              den Spam-Ordner oder kontaktiere uns.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button href="/tickets" variant="primary">
                Weitere Termine ansehen
              </Button>
              <Link
                href="/kontakt"
                className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
              >
                Kontakt
              </Link>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
