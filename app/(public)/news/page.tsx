import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getPublizierteNews } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 300

export const metadata: Metadata = {
  title: "News & Pressestimmen — Mord'Z'Nacht",
  description:
    "Aktuelles aus dem Mord'Z'Nacht-Ensemble: Zeitungsartikel, Pressemitteilungen und Neuigkeiten rund um das schweizerdeutsche Krimidinner-Theater.",
  alternates: { canonical: absoluteUrl('/news') },
  openGraph: {
    title: "News — Mord'Z'Nacht",
    description:
      'Pressestimmen und Neuigkeiten aus dem Krimidinner-Theater der Ostschweiz und Liechtenstein.',
    url: absoluteUrl('/news'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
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

export default async function NewsListePage() {
  const news = await getPublizierteNews()

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Start', path: '/' },
          { name: 'News', path: '/news' },
        ]}
      />

      <PageHero
        eyebrow="Aktuelles"
        titel="News & Pressestimmen"
        lead="Zeitungsartikel, Pressemitteilungen und Neuigkeiten aus dem Mord'Z'Nacht-Ensemble."
      />

      <Section tone="default" spacing="md">
        <Container size="lg">
          {news.length === 0 ? (
            <p className="text-center font-sans text-foreground/70">
              Aktuell gibt es keine News. Schau bald wieder vorbei.
            </p>
          ) : (
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {news.map((artikel) => (
                <li key={artikel.id}>
                  <Link
                    href={`/news/${artikel.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] transition hover:border-bordeaux-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
                  >
                    {artikel.titelbildUrl ? (
                      <Image
                        src={artikel.titelbildUrl}
                        alt={artikel.titel}
                        width={800}
                        height={450}
                        className="aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="aspect-[16/9] w-full bg-gradient-to-br from-bordeaux/30 to-[#0a0a0a]"
                      />
                    )}
                    <div className="flex flex-1 flex-col gap-3 p-6">
                      <div className="flex items-center gap-3 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                        <span>{KATEGORIE_LABEL[artikel.kategorie] ?? 'News'}</span>
                        {artikel.publiziertAm ? (
                          <>
                            <span aria-hidden="true">•</span>
                            <time dateTime={artikel.publiziertAm.toISOString()}>
                              {formatDate(artikel.publiziertAm)}
                            </time>
                          </>
                        ) : null}
                      </div>
                      <h2 className="font-serif text-xl text-foreground transition group-hover:text-bordeaux-light">
                        {artikel.titel}
                      </h2>
                      {artikel.kurzbeschreibung ? (
                        <p className="font-sans text-sm leading-relaxed text-foreground/70">
                          {artikel.kurzbeschreibung}
                        </p>
                      ) : null}
                      <span className="mt-auto pt-2 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light">
                        Weiterlesen →
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>
    </>
  )
}
