import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getAlleStuecke } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Unsere Stücke — Krimidinner in der Ostschweiz & Liechtenstein',
  description:
    "Alle Krimidinner-Stücke von Mord'Z'Nacht im Überblick. Spannende Abende voller Mord, Motive und Menüs in der Ostschweiz, im Rheintal und in Liechtenstein.",
  alternates: { canonical: absoluteUrl('/stuecke') },
  openGraph: {
    title: "Unsere Stücke — Mord'Z'Nacht",
    description:
      'Alle aktuellen Krimidinner-Stücke im Überblick. Schweizerdeutsches Dinner-Theater in der Ostschweiz und Liechtenstein.',
    url: absoluteUrl('/stuecke'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default async function StueckeListePage() {
  const stuecke = await getAlleStuecke()

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Start', path: '/' },
          { name: 'Stücke', path: '/stuecke' },
        ]}
      />

      <PageHero
        eyebrow="Unser Repertoire"
        titel="Unsere Stücke"
        lead="Jedes Stück von Mord'Z'Nacht ist ein eigens entwickelter Krimi — geschrieben, inszeniert und gespielt von unserem Ensemble aus der Ostschweiz und Liechtenstein. Wähle den Fall, der dich reizt."
      />

      <Section tone="default" spacing="md">
        <Container size="lg">
          {stuecke.length === 0 ? (
            <p className="text-center font-sans text-foreground/70">
              Aktuell sind keine Stücke im Repertoire. Schau bald wieder vorbei.
            </p>
          ) : (
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {stuecke.map((stueck) => (
                <li key={stueck.id}>
                  <Link
                    href={`/stuecke/${stueck.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] transition hover:border-bordeaux-light/40 hover:shadow-[0_8px_32px_rgba(201,168,76,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
                  >
                    {stueck.bildUrl ? (
                      <Image
                        src={stueck.bildUrl}
                        alt={stueck.titel}
                        width={800}
                        height={600}
                        className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="aspect-[4/3] w-full bg-gradient-to-br from-bordeaux/40 via-[#140606] to-[#0a0a0a]"
                      />
                    )}
                    <div className="flex flex-1 flex-col gap-3 p-6">
                      <h2 className="font-serif text-2xl text-foreground transition group-hover:text-bordeaux-light">
                        {stueck.titel}
                      </h2>
                      {stueck.kurzbeschreibung ? (
                        <p className="font-sans text-sm leading-relaxed text-foreground/70">
                          {stueck.kurzbeschreibung}
                        </p>
                      ) : null}
                      <span className="mt-auto inline-flex items-center gap-2 pt-2 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light">
                        Fall öffnen <span aria-hidden="true">→</span>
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
