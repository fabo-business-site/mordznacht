import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const metadata: Metadata = {
  title: "Gutscheine — Mord'Z'Nacht",
  description:
    "Verschenke einen unvergesslichen Krimidinner-Abend: Gutscheine von Mord'Z'Nacht — das perfekte Geschenk für Krimi-Fans.",
  alternates: { canonical: absoluteUrl('/gutscheine') },
  openGraph: {
    title: "Gutscheine — Mord'Z'Nacht",
    description:
      "Verschenke einen unvergesslichen Krimidinner-Abend: Gutscheine von Mord'Z'Nacht — das perfekte Geschenk für Krimi-Fans.",
    url: absoluteUrl('/gutscheine'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

const VORTEILE = [
  {
    titel: 'Flexibel einlösbar',
    text: 'Für jedes Stück, jede Spielstätte und jeden Termin — der Beschenkte entscheidet selbst, wann der Krimi-Abend stattfindet.',
  },
  {
    titel: 'Sofort verfügbar',
    text: 'Nach der Zahlung bekommst du den Gutschein als PDF direkt per Mail. Auf Wunsch senden wir ihn parallel an den Empfänger.',
  },
  {
    titel: 'Drei Jahre gültig',
    text: 'Kein Stress mit Ablaufdaten: Unsere Gutscheine sind drei Jahre lang einlösbar.',
  },
  {
    titel: 'Wunschbetrag möglich',
    text: 'Wähle aus festen Stufen oder gib einen Wunschbetrag zwischen CHF 30 und CHF 1000 ein.',
  },
]

export default function GutscheinePage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Start', path: '/' },
          { name: 'Gutscheine', path: '/gutscheine' },
        ]}
      />

      <PageHero
        eyebrow="Das perfekte Geschenk"
        titel="Gutscheine"
        lead="Schenke einen unvergesslichen Krimi-Dinner-Abend. Unsere Gutscheine sind flexibel einlösbar und das ideale Geschenk für Geburtstage, Jubiläen oder einfach zwischendurch."
      />

      <Section tone="dark" spacing="md">
        <Container size="lg">
          <div className="grid gap-6 sm:grid-cols-2">
            {VORTEILE.map((v) => (
              <div
                key={v.titel}
                className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6"
              >
                <h3 className="font-serif text-xl text-foreground">
                  {v.titel}
                </h3>
                <p className="mt-2 font-sans text-sm text-foreground/70">
                  {v.text}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center gap-3 text-center">
            <p className="font-sans text-sm text-foreground/70">
              Bereit? Stelle deinen Gutschein in wenigen Sekunden zusammen.
            </p>
            <Button href="/gutscheine/kaufen" variant="primary" size="lg">
              Gutschein kaufen
            </Button>
            <p className="font-sans text-xs text-foreground/50">
              oder{' '}
              <Link href="/kontakt" className="text-bordeaux-light hover:underline">
                kontaktiere uns
              </Link>{' '}
              für einen individuellen Wunsch.
            </p>
          </div>
        </Container>
      </Section>
    </>
  )
}
