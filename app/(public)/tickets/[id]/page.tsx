import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { getEventById } from '@/lib/airtable'
import { getRestaurantById } from '@/lib/airtable/restaurants'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 120

type Params = { params: { id: string } }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const event = await getEventById(params.id).catch(() => null)
  if (!event) {
    return { title: "Termin nicht gefunden — Mord'Z'Nacht" }
  }
  const title = `${event.stueckName ?? event.name} — ${event.restaurantName ?? ''} | Tickets`
  return {
    title,
    description: `${event.stueckName ?? event.name} bei ${event.restaurantName ?? 'Mord\'Z\'Nacht'} — Krimidinner-Abend mit ${event.kontingentVerfuegbar} freien Plätzen.`,
    alternates: { canonical: absoluteUrl(`/tickets/${params.id}`) },
    openGraph: {
      title,
      url: absoluteUrl(`/tickets/${params.id}`),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: 'website',
    },
  }
}

const dateFmt = new Intl.DateTimeFormat('de-CH', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Zurich',
})

function chf(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

export default async function EventDetailPage({ params }: Params) {
  const event = await getEventById(params.id).catch(() => null)
  if (!event) notFound()

  const linkedRestaurant = event.restaurantId
    ? await getRestaurantById(event.restaurantId).catch(() => null)
    : null
  const restaurantDisplayName =
    linkedRestaurant?.name ?? event.restaurantName ?? null

  const ausverkauft =
    event.status === 'Ausverkauft' || event.kontingentVerfuegbar <= 0

  // TheaterEvent JSON-LD
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TheaterEvent',
    name: event.stueckName ?? event.name,
    startDate: event.datum?.toISOString(),
    eventStatus:
      event.status === 'Abgesagt'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: event.restaurantName ?? siteConfig.name,
    },
    offers: {
      '@type': 'Offer',
      price: event.preisProPerson,
      priceCurrency: 'CHF',
      availability: ausverkauft
        ? 'https://schema.org/SoldOut'
        : 'https://schema.org/InStock',
      url: absoluteUrl(`/tickets/${event.id}/checkout`),
    },
    organizer: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Start', path: '/' },
          { name: 'Tickets', path: '/tickets' },
          {
            name: event.stueckName ?? event.name,
            path: `/tickets/${event.id}`,
          },
        ]}
      />
      <PageHero
        eyebrow={event.datum ? dateFmt.format(event.datum) : 'Termin folgt'}
        titel={event.stueckName ?? event.name}
        lead={event.restaurantName ?? undefined}
      />

      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="grid gap-8 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-8 sm:grid-cols-2">
            <dl className="space-y-4 font-sans text-sm text-foreground/80">
              <div>
                <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                  Datum
                </dt>
                <dd className="mt-1 text-base text-foreground">
                  {event.datum ? dateFmt.format(event.datum) : 'folgt'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                  Einlass / Beginn
                </dt>
                <dd className="mt-1 text-base text-foreground">
                  {event.einlass ?? '18:30'} / {event.uhrzeit ?? '19:00'} Uhr
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                  Restaurant
                </dt>
                <dd className="mt-1 text-base text-foreground">
                  {event.restaurantId ? (
                    <Link
                      href={`/restaurants/${event.restaurantId}`}
                      className="text-bordeaux-light hover:underline"
                    >
                      {restaurantDisplayName ?? 'Zur Spielstätte'}
                    </Link>
                  ) : (
                    (restaurantDisplayName ?? '—')
                  )}
                </dd>
              </div>
            </dl>
            <dl className="space-y-4 font-sans text-sm text-foreground/80">
              <div>
                <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                  Preis pro Person
                </dt>
                <dd className="mt-1 text-base text-foreground">
                  {chf(event.preisProPerson)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                  Verfügbarkeit
                </dt>
                <dd className="mt-1 text-base text-foreground">
                  {ausverkauft
                    ? 'Ausverkauft'
                    : `${event.kontingentVerfuegbar} freie Plätze`}
                </dd>
              </div>
              {event.stornofristStunden ? (
                <div>
                  <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                    Stornierung möglich bis
                  </dt>
                  <dd className="mt-1 text-base text-foreground">
                    {event.stornofristStunden}h vor Beginn
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          {event.notizen ? (
            <div className="mt-6 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6">
              <h2 className="mb-3 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                Hinweise
              </h2>
              <p className="whitespace-pre-line font-sans text-sm leading-relaxed text-foreground/80">
                {event.notizen}
              </p>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {!ausverkauft ? (
              <Button
                href={`/tickets/${event.id}/checkout`}
                variant="primary"
                size="lg"
                fullWidth
              >
                Jetzt Tickets buchen
              </Button>
            ) : (
              <Button
                href={`/warteliste/${event.id}`}
                variant="secondary"
                size="lg"
                fullWidth
              >
                Auf Warteliste setzen
              </Button>
            )}
            <Link
              href="/tickets"
              className="inline-flex min-h-[56px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
            >
              Alle Termine
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
