import type { Metadata } from 'next'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { OrganizationJsonLd } from '@/components/seo/OrganizationJsonLd'

export const metadata: Metadata = {
  title: "Krimidinner-Theater in Ostschweiz & Liechtenstein",
  description:
    "Mord'Z'Nacht: Schweizerdeutsches Krimidinner-Theater in der Ostschweiz, Liechtenstein und im Rheintal. Mysteriöse Abende mit Dinner, Live-Theater und Mord. Tickets online.",
  alternates: { canonical: '/' },
  openGraph: {
    title: "Mord'Z'Nacht — Krimidinner in Ostschweiz & Liechtenstein",
    description:
      "Schweizerdeutsches Krimidinner-Theater. Live-Inszenierung, Dinner und Mord. Termine in der Ostschweiz, Liechtenstein und im Rheintal.",
    url: '/',
  },
}

export default function HomePage() {
  return (
    <>
      <OrganizationJsonLd />
      <main>
        {/* Hero */}
        <Section spacing="lg" className="relative overflow-hidden">
          <Container size="md" className="text-center">
            <p className="mb-4 font-sans text-xs uppercase tracking-[0.3em] text-gold sm:text-sm">
              Krimidinner-Theater
            </p>
            <h1 className="mb-6 font-serif text-5xl leading-tight text-foreground sm:text-7xl">
              Mord&apos;Z&apos;Nacht
            </h1>
            <Divider width="md" className="mb-6" />
            <p className="mx-auto mb-10 max-w-2xl text-base text-foreground/80 sm:text-lg">
              Ein Abend voller Spannung, Genuss und Mysterium. Live-Theater und
              Drei-Gang-Dinner in ausgewählten Restaurants der{' '}
              <strong className="text-foreground">Ostschweiz</strong>, in{' '}
              <strong className="text-foreground">Liechtenstein</strong> und im{' '}
              <strong className="text-foreground">Rheintal</strong>.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button href="/tickets" variant="primary" size="lg">
                Tickets sichern
              </Button>
              <Button href="/stuecke" variant="secondary" size="lg">
                Stücke entdecken
              </Button>
            </div>
          </Container>
        </Section>

        {/* Intro / Was erwartet Sie */}
        <Section tone="dark" spacing="md">
          <Container size="md">
            <div className="text-center">
              <Heading
                as="h2"
                size="lg"
                eyebrow="Der Abend"
                className="items-center"
              >
                Dinner. Drama. Ein Mordfall.
              </Heading>
              <Divider className="my-8" />
            </div>
            <div className="grid gap-10 sm:grid-cols-3 sm:gap-6">
              <div className="text-center">
                <p className="mb-3 font-serif text-xl text-gold">Einlass</p>
                <p className="text-foreground/80">18:30 Uhr</p>
                <p className="text-sm text-foreground/60">
                  Empfang mit Apéro
                </p>
              </div>
              <div className="text-center">
                <p className="mb-3 font-serif text-xl text-gold">Beginn</p>
                <p className="text-foreground/80">19:00 Uhr</p>
                <p className="text-sm text-foreground/60">
                  Das Stück hebt an
                </p>
              </div>
              <div className="text-center">
                <p className="mb-3 font-serif text-xl text-gold">Dauer</p>
                <p className="text-foreground/80">ca. 4 Stunden</p>
                <p className="text-sm text-foreground/60">
                  Drei Gänge, drei Akte
                </p>
              </div>
            </div>
          </Container>
        </Section>

        {/* Platzhalter-Sektion — wird in Schritt 4 mit echten Events-Previews
            und Restaurant-Liste gefüllt */}
        <Section tone="darker" spacing="md" aria-label="Ausblick">
          <Container size="md" className="text-center">
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-gold/70">
              In Kürze
            </p>
            <p className="mt-4 text-foreground/60">
              Events, Ensemble und Restaurants werden in den nächsten
              Aufbauschritten hier sichtbar.
            </p>
          </Container>
        </Section>
      </main>
    </>
  )
}
