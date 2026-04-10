import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAlleStuecke, getStueckBySlug } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 300

type Params = { slug: string }

export async function generateStaticParams() {
  const stuecke = await getAlleStuecke()
  return stuecke.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const stueck = await getStueckBySlug(params.slug)
  if (!stueck) return { title: 'Stück nicht gefunden' }

  const title =
    stueck.seoTitel ?? `${stueck.titel} — Krimidinner von Mord'Z'Nacht`
  const description =
    stueck.seoBeschreibung ??
    stueck.kurzbeschreibung ??
    `${stueck.titel} — ein Krimidinner-Stück von Mord'Z'Nacht. Schweizerdeutsches Dinner-Theater in der Ostschweiz und Liechtenstein.`

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/stuecke/${stueck.slug}`) },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/stuecke/${stueck.slug}`),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: 'article',
      images: stueck.bildUrl ? [{ url: stueck.bildUrl }] : undefined,
    },
  }
}

export default async function StueckDetailPage({
  params,
}: {
  params: Params
}) {
  const stueck = await getStueckBySlug(params.slug)
  if (!stueck) notFound()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TheaterEvent',
    name: stueck.titel,
    description: stueck.kurzbeschreibung ?? stueck.beschreibung ?? undefined,
    image: stueck.bildUrl ?? undefined,
    url: absoluteUrl(`/stuecke/${stueck.slug}`),
    performer: {
      '@type': 'TheaterGroup',
      name: siteConfig.name,
      url: siteConfig.url,
    },
    location: {
      '@type': 'Place',
      name: 'Verschiedene Restaurants in der Ostschweiz & Liechtenstein',
      address: {
        '@type': 'PostalAddress',
        addressRegion: 'Ostschweiz',
        addressCountry: 'CH',
      },
    },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl('/tickets'),
      availability: 'https://schema.org/InStock',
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
          { name: 'Stücke', path: '/stuecke' },
          { name: stueck.titel, path: `/stuecke/${stueck.slug}` },
        ]}
      />

      <PageHero
        eyebrow="Krimidinner-Stück"
        titel={stueck.titel}
        lead={stueck.kurzbeschreibung ?? undefined}
      >
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Button href="/tickets" variant="primary">
            Tickets ansehen
          </Button>
          <Button href="/stuecke" variant="ghost">
            Alle Stücke
          </Button>
        </div>
      </PageHero>

      {stueck.bildUrl ? (
        <Section tone="dark" spacing="sm">
          <Container size="lg">
            <div className="overflow-hidden rounded-2xl border border-bordeaux-light/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={stueck.bildUrl}
                alt={stueck.titel}
                className="h-auto w-full object-cover"
              />
            </div>
          </Container>
        </Section>
      ) : null}

      <Section tone="default" spacing="md">
        <Container size="md">
          {stueck.beschreibung ? (
            <div className="prose prose-invert max-w-none font-sans text-base leading-relaxed text-foreground/85 sm:text-lg">
              {stueck.beschreibung.split(/\n{2,}/).map((para, i) => (
                <p key={i} className="mb-5 whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          ) : (
            <p className="font-sans text-foreground/70">
              Details zu diesem Stück folgen in Kürze.
            </p>
          )}

          {stueck.galerieBilder && stueck.galerieBilder.length > 0 ? (
            <div className="mt-14">
              <h2 className="mb-6 font-serif text-2xl text-foreground">
                Impressionen
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stueck.galerieBilder.map((url, i) => (
                  <li
                    key={i}
                    className="overflow-hidden rounded-xl border border-bordeaux-light/10"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${stueck.titel} — Bild ${i + 1}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-14 flex flex-wrap items-center gap-4 border-t border-bordeaux-light/10 pt-8">
            <Button href="/tickets" variant="primary">
              Jetzt Tickets sichern
            </Button>
            <Link
              href="/stuecke"
              className="font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:text-bordeaux-light/80"
            >
              ← Zurück zur Übersicht
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
