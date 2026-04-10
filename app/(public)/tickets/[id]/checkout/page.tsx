import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { CheckoutForm } from '@/components/forms/CheckoutForm'
import { getEventById } from '@/lib/airtable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Checkout — Mord'Z'Nacht",
  robots: { index: false, follow: false },
}

type Params = { params: { id: string } }

export default async function CheckoutPage({ params }: Params) {
  const event = await getEventById(params.id).catch(() => null)
  if (!event) notFound()
  if (event.status !== 'Aktiv' || event.kontingentVerfuegbar <= 0) {
    redirect(`/tickets/${event.id}`)
  }

  const maxTickets = Math.min(20, event.kontingentVerfuegbar)

  return (
    <>
      <PageHero
        eyebrow="Checkout"
        titel="Tickets buchen"
        lead={`${event.stueckName ?? event.name}${event.restaurantName ? ` · ${event.restaurantName}` : ''}`}
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <CheckoutForm
            eventId={event.id}
            eventName={`${event.stueckName ?? event.name}`}
            preisProPerson={event.preisProPerson}
            maxTickets={maxTickets}
          />
        </Container>
      </Section>
    </>
  )
}
