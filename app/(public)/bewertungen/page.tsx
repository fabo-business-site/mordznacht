import type { Metadata } from 'next'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import {
  getGenehmigteBewertungen,
  getBewertungsStats,
} from '@/lib/airtable'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 600

export const metadata: Metadata = {
  title: "Gästebewertungen — Mord'Z'Nacht",
  description:
    "Was unsere Gäste über Mord'Z'Nacht sagen — echte Bewertungen zu Show, Essen und Service aus unseren Krimidinner-Abenden.",
  alternates: { canonical: absoluteUrl('/bewertungen') },
  openGraph: {
    title: "Gästebewertungen — Mord'Z'Nacht",
    description:
      "Echte Bewertungen zu Mord'Z'Nacht: Show, Essen, Service, Gesamterlebnis.",
    url: absoluteUrl('/bewertungen'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

function Stars({ value }: { value: number }) {
  const full = Math.round(value)
  return (
    <span aria-label={`${value.toFixed(1)} von 5 Sternen`} className="text-bordeaux-light">
      {'★'.repeat(full)}
      <span className="text-foreground/20">{'★'.repeat(5 - full)}</span>
    </span>
  )
}

function formatDate(d: Date | null): string {
  if (!d) return ''
  return new Intl.DateTimeFormat('de-CH', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Zurich',
  }).format(d)
}

export default async function BewertungenPage() {
  const [bewertungen, stats] = await Promise.all([
    getGenehmigteBewertungen(60),
    getBewertungsStats(),
  ])

  const jsonLd = stats.anzahl > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: siteConfig.name,
        url: siteConfig.url,
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: stats.durchschnitt.toFixed(1),
          bestRating: '5',
          worstRating: '1',
          ratingCount: stats.anzahl,
        },
      }
    : null

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
      <BreadcrumbJsonLd
        items={[
          { name: 'Start', path: '/' },
          { name: 'Bewertungen', path: '/bewertungen' },
        ]}
      />

      <PageHero
        eyebrow="Echte Stimmen"
        titel="Gästebewertungen"
        lead="Was unsere Gäste nach dem Abend bei uns schreiben — ungefiltert, nur moderiert."
      />

      {stats.anzahl > 0 ? (
        <Section tone="default" spacing="sm" aria-labelledby="bewertungen-stats">
          <Container size="md">
            <div className="grid gap-6 rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center sm:grid-cols-3">
              <div>
                <div className="font-serif text-4xl text-bordeaux-light">
                  {stats.durchschnitt.toFixed(1)}
                </div>
                <div className="mt-1 font-sans text-xs uppercase tracking-[0.2em] text-foreground/60">
                  Durchschnitt (max. 5)
                </div>
              </div>
              <div>
                <div className="font-serif text-4xl text-bordeaux-light">
                  {stats.anzahl}
                </div>
                <div className="mt-1 font-sans text-xs uppercase tracking-[0.2em] text-foreground/60">
                  Bewertungen
                </div>
              </div>
              <div>
                <div className="font-serif text-4xl text-bordeaux-light">
                  {stats.weiterempfehlungProzent}%
                </div>
                <div className="mt-1 font-sans text-xs uppercase tracking-[0.2em] text-foreground/60">
                  Weiterempfehlung
                </div>
              </div>
            </div>
          </Container>
        </Section>
      ) : null}

      <Section tone="dark" spacing="md" aria-labelledby="bewertungen-liste">
        <Container size="lg">
          <h2 id="bewertungen-liste" className="sr-only">
            Bewertungen
          </h2>
          {bewertungen.length === 0 ? (
            <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-8 text-center">
              <p className="font-serif text-xl text-foreground">
                Noch keine öffentlichen Bewertungen.
              </p>
              <p className="mt-3 font-sans text-sm text-foreground/70">
                Warst du schon bei uns? Dann freuen wir uns über dein Feedback.
              </p>
              <div className="mt-6">
                <Button href="/bewertung" variant="primary">
                  Bewertung abgeben
                </Button>
              </div>
            </div>
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {bewertungen.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-col gap-3 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={b.durchschnitt} />
                    <span className="font-sans text-xs text-foreground/50">
                      {formatDate(b.veroeffentlichtAm ?? b.erstelltAm)}
                    </span>
                  </div>
                  {b.kommentar ? (
                    <p className="font-sans text-sm leading-relaxed text-foreground/80">
                      „{b.kommentar}"
                    </p>
                  ) : null}
                  <div className="mt-auto font-serif text-sm text-bordeaux-light">
                    — {b.oeffentlicherName ?? 'Anonym'}
                  </div>
                  <div className="grid grid-cols-4 gap-2 border-t border-bordeaux-light/10 pt-3 font-sans text-xs text-foreground/60">
                    <div className="text-center">
                      <div className="text-bordeaux-light">{b.sterneShow}</div>
                      <div>Show</div>
                    </div>
                    <div className="text-center">
                      <div className="text-bordeaux-light">{b.sterneEssen}</div>
                      <div>Essen</div>
                    </div>
                    <div className="text-center">
                      <div className="text-bordeaux-light">{b.sterneService}</div>
                      <div>Service</div>
                    </div>
                    <div className="text-center">
                      <div className="text-bordeaux-light">{b.sterneGesamt}</div>
                      <div>Gesamt</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>
    </>
  )
}
