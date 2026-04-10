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
  title: "Buchung abgebrochen — Mord'Z'Nacht",
  robots: { index: false, follow: false },
}

type Params = { params: { id: string } }

export default async function CheckoutCancelPage({ params }: Params) {
  const buchung = await getBuchungById(params.id).catch(() => null)
  if (!buchung) notFound()

  return (
    <>
      <PageHero
        eyebrow="Zahlung abgebrochen"
        titel="Kein Problem"
        lead="Du hast den Bezahlvorgang abgebrochen. Deine Reservation ist noch 30 Minuten gültig — du kannst die Zahlung erneut starten oder zur Banküberweisung wechseln."
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center">
            <p className="font-serif text-xl text-foreground">
              {buchung.eventName ?? 'Deine Reservation'}
            </p>
            <p className="mt-2 font-sans text-sm text-foreground/70">
              {buchung.anzahlTickets} Ticket
              {buchung.anzahlTickets > 1 ? 's' : ''} sind weiterhin für dich
              vorgemerkt.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {buchung.eventId ? (
                <Button
                  href={`/tickets/${buchung.eventId}/checkout`}
                  variant="primary"
                >
                  Erneut versuchen
                </Button>
              ) : null}
              <Link
                href="/tickets"
                className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
              >
                Zurück zum Spielplan
              </Link>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
