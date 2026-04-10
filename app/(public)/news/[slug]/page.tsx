import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPublizierteNews } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 300

type Params = { slug: string }

export async function generateStaticParams() {
  const news = await getPublizierteNews()
  return news.map((n) => ({ slug: n.slug }))
}

const KATEGORIE_LABEL: Record<string, string> = {
  news: 'News',
  zeitungsartikel: 'Zeitungsartikel',
  pressemitteilung: 'Pressemitteilung',
}

function formatDate(date: Date | null): string {
  if (!date) return ''
  return new Intl.DateTimeFormat('de-CH', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

async function findArtikel(slug: string) {
  const all = await getPublizierteNews()
  return all.find((n) => n.slug === slug) ?? null
}

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const artikel = await findArtikel(params.slug)
  if (!artikel) return { title: 'Artikel nicht gefunden' }
  const title = `${artikel.titel} — Mord'Z'Nacht`
  const description =
    artikel.kurzbeschreibung ??
    artikel.inhalt.slice(0, 160).replace(/\s+/g, ' ').trim()
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/news/${artikel.slug}`) },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/news/${artikel.slug}`),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: 'article',
      publishedTime: artikel.publiziertAm?.toISOString(),
      images: artikel.titelbildUrl ? [{ url: artikel.titelbildUrl }] : undefined,
    },
  }
}

export default async function NewsDetailPage({
  params,
}: {
  params: Params
}) {
  const artikel = await findArtikel(params.slug)
  if (!artikel) notFound()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: artikel.titel,
    description: artikel.kurzbeschreibung ?? undefined,
    image: artikel.titelbildUrl ?? undefined,
    datePublished: artikel.publiziertAm?.toISOString(),
    author: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
    },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntityOfPage: absoluteUrl(`/news/${artikel.slug}`),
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
          { name: 'News', path: '/news' },
          { name: artikel.titel, path: `/news/${artikel.slug}` },
        ]}
      />

      <PageHero
        eyebrow={`${KATEGORIE_LABEL[artikel.kategorie] ?? 'News'}${
          artikel.publiziertAm ? ' · ' + formatDate(artikel.publiziertAm) : ''
        }`}
        titel={artikel.titel}
        lead={artikel.kurzbeschreibung ?? undefined}
      />

      {artikel.titelbildUrl ? (
        <Section tone="dark" spacing="sm">
          <Container size="lg">
            <div className="overflow-hidden rounded-2xl border border-bordeaux-light/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={artikel.titelbildUrl}
                alt={artikel.titel}
                className="h-auto w-full object-cover"
              />
            </div>
          </Container>
        </Section>
      ) : null}

      <Section tone="default" spacing="md">
        <Container size="md">
          <div className="font-sans text-base leading-relaxed text-foreground/85 sm:text-lg">
            {artikel.inhalt.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="mb-5 whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>
          <div className="mt-14 border-t border-bordeaux-light/10 pt-8">
            <Link
              href="/news"
              className="font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:text-bordeaux-light/80"
            >
              ← Alle News
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
