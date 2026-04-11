import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Button } from '@/components/ui/Button'
import { getRestaurantById } from '@/lib/airtable/restaurants'
import { getKommendeEvents } from '@/lib/airtable/events'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 300

type Params = { params: { id: string } }

export async function generateMetadata({
  params,
}: Params): Promise<Metadata> {
  const restaurant = await getRestaurantById(params.id).catch(() => null)
  if (!restaurant) {
    return { title: "Restaurant nicht gefunden — Mord'Z'Nacht" }
  }
  const title = `${restaurant.name}${restaurant.ort ? `, ${restaurant.ort}` : ''} — Spielstätte`
  return {
    title,
    description:
      restaurant.beschreibung?.slice(0, 180) ??
      `Spielstätte für Mord'Z'Nacht-Krimidinner: ${restaurant.name}${
        restaurant.ort ? ` in ${restaurant.ort}` : ''
      }.`,
    alternates: { canonical: absoluteUrl(`/restaurants/${params.id}`) },
    openGraph: {
      title,
      url: absoluteUrl(`/restaurants/${params.id}`),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: 'website',
      images: restaurant.logoUrl ? [{ url: restaurant.logoUrl }] : undefined,
    },
  }
}

const dateFmt = new Intl.DateTimeFormat('de-CH', {
  weekday: 'short',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Zurich',
})

export default async function RestaurantDetailPage({ params }: Params) {
  const restaurant = await getRestaurantById(params.id).catch(() => null)
  if (!restaurant || !restaurant.aktiv) notFound()

  // Events die mit diesem Restaurant verknüpft sind
  const allEvents = await getKommendeEvents().catch(() => [])
  const events = allEvents.filter((e) => e.restaurantId === restaurant.id)

  // Nur anzeigen wenn es mindestens einen Event gibt (vom Brief so gefordert)
  if (events.length === 0) notFound()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: restaurant.name,
    address: restaurant.adresse
      ? {
          '@type': 'PostalAddress',
          streetAddress: restaurant.adresse,
          postalCode: restaurant.plz ?? undefined,
          addressLocality: restaurant.ort ?? undefined,
          addressCountry: 'CH',
        }
      : undefined,
    url: restaurant.website ?? undefined,
    telephone: restaurant.telefon ?? undefined,
    image: restaurant.logoUrl ?? undefined,
    description: restaurant.beschreibung ?? undefined,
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
          { name: 'Restaurants', path: '/sponsoren' },
          { name: restaurant.name, path: `/restaurants/${restaurant.id}` },
        ]}
      />
      <PageHero
        eyebrow="Spielstätte"
        titel={restaurant.name}
        lead={[restaurant.ort, restaurant.adresse].filter(Boolean).join(' · ')}
      />

      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="grid gap-8 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-8 md:grid-cols-[minmax(0,1fr)_220px]">
            <div className="flex flex-col gap-4 font-sans text-sm text-foreground/80">
              {restaurant.beschreibung ? (
                <p className="whitespace-pre-line font-sans text-base leading-relaxed text-foreground/85">
                  {restaurant.beschreibung}
                </p>
              ) : null}

              <dl className="mt-2 grid gap-4 sm:grid-cols-2">
                {restaurant.adresse || restaurant.ort ? (
                  <div>
                    <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                      Adresse
                    </dt>
                    <dd className="mt-1 text-foreground">
                      {restaurant.adresse ? (
                        <>
                          {restaurant.adresse}
                          <br />
                        </>
                      ) : null}
                      {[restaurant.plz, restaurant.ort]
                        .filter(Boolean)
                        .join(' ')}
                    </dd>
                  </div>
                ) : null}
                {restaurant.telefon ? (
                  <div>
                    <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                      Telefon
                    </dt>
                    <dd className="mt-1 text-foreground">
                      <a
                        href={`tel:${restaurant.telefon.replace(/\s+/g, '')}`}
                        className="hover:text-bordeaux-light"
                      >
                        {restaurant.telefon}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {restaurant.website ? (
                  <div className="sm:col-span-2">
                    <dt className="text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                      Website
                    </dt>
                    <dd className="mt-1 text-foreground">
                      <a
                        href={restaurant.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-bordeaux-light"
                      >
                        {restaurant.website.replace(/^https?:\/\//, '')}
                      </a>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            {restaurant.logoUrl ? (
              <div className="flex items-start justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={restaurant.logoUrl}
                  alt={`${restaurant.name} Logo`}
                  className="h-auto w-full max-w-[200px] object-contain"
                />
              </div>
            ) : null}
          </div>

          {restaurant.fotos.length > 0 ? (
            <div className="mt-10">
              <Heading
                as="h2"
                size="md"
                eyebrow="Impressionen"
                className="mb-6"
              >
                Das Restaurant
              </Heading>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {restaurant.fotos.map((url, idx) => (
                  <li
                    key={`${url}-${idx}`}
                    className="overflow-hidden rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${restaurant.name} Foto ${idx + 1}`}
                      className="h-56 w-full object-cover"
                      loading="lazy"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-12">
            <Heading
              as="h2"
              size="md"
              eyebrow="Termine"
              className="mb-6"
            >
              Krimidinner hier
            </Heading>
            <ul className="flex flex-col gap-4">
              {events.map((ev) => {
                const ausverkauft =
                  ev.status === 'Ausverkauft' || ev.kontingentVerfuegbar <= 0
                return (
                  <li
                    key={ev.id}
                    className="flex flex-col gap-3 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-serif text-xl text-foreground">
                        {ev.stueckName ?? ev.name}
                      </p>
                      <p className="mt-1 font-sans text-sm text-foreground/70">
                        {ev.datum ? dateFmt.format(ev.datum) : 'Termin folgt'}
                        {ev.uhrzeit ? ` · ${ev.uhrzeit} Uhr` : ''}
                      </p>
                    </div>
                    <Button
                      href={
                        ausverkauft
                          ? `/warteliste/${ev.id}`
                          : `/tickets/${ev.id}/checkout`
                      }
                      variant={ausverkauft ? 'secondary' : 'primary'}
                    >
                      {ausverkauft ? 'Warteliste' : 'Tickets'}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="mt-10 flex">
            <Link
              href="/tickets"
              className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
            >
              Alle Termine
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
