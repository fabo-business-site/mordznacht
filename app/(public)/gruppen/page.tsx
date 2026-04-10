import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { GruppenForm } from '@/components/forms/GruppenForm'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Gruppenanfrage ab 10 Personen — Mord'Z'Nacht",
  description:
    "Firmenanlass, Vereinsabend oder Geburtstag? Stellen Sie Ihre Gruppenanfrage ab 10 Personen bei Mord'Z'Nacht — individuelle Betreuung und massgeschneidertes Krimidinner-Erlebnis.",
  alternates: { canonical: absoluteUrl('/gruppen') },
  openGraph: {
    title: "Gruppenanfrage ab 10 Personen — Mord'Z'Nacht",
    description:
      "Krimidinner für Gruppen ab 10 Personen. Firmenanlässe, Vereinsabende, Geburtstage — wir kümmern uns um alles.",
    url: absoluteUrl('/gruppen'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

const VORTEILE = [
  {
    titel: 'Persönliche Betreuung',
    text: 'Ein fester Ansprechpartner von der ersten Anfrage bis zum Abend selbst — kein anonymes Formular-Ping-Pong.',
  },
  {
    titel: 'Bevorzugte Sitzplätze',
    text: 'Ihre Gruppe sitzt zusammen — reservierte Tische im besten Bereich des Saals, abgestimmt auf Ihre Gruppengrösse.',
  },
  {
    titel: 'Flexible Menü-Wünsche',
    text: 'Vegetarisch, vegan, glutenfrei, allergenfrei — wir gehen auf individuelle Bedürfnisse Ihrer Gäste ein.',
  },
  {
    titel: 'Faire Gruppenkonditionen',
    text: 'Ab 10 Personen profitieren Sie von vergünstigten Paketpreisen und optionalem Vorabgetränk-Empfang.',
  },
]

export default function GruppenPage() {
  return (
    <>
      <PageHero
        eyebrow="Ab 10 Personen"
        titel="Gruppenanfrage"
        lead="Firmenanlass, Vereinsabend, runder Geburtstag oder Junggesellinnenabschied — mit einer Gruppe ab 10 Personen bieten wir euch individuelle Betreuung und ein massgeschneidertes Krimi-Erlebnis."
      />

      <Section tone="default" spacing="md" aria-labelledby="gruppen-vorteile">
        <Container size="lg">
          <h2
            id="gruppen-vorteile"
            className="mb-10 text-center font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light sm:text-sm"
          >
            Was euch erwartet
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2">
            {VORTEILE.map((v) => (
              <li
                key={v.titel}
                className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6"
              >
                <h3 className="mb-2 font-serif text-xl text-bordeaux-light">{v.titel}</h3>
                <p className="font-sans text-sm leading-relaxed text-foreground/80">
                  {v.text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="dark" spacing="md" id="gruppen-formular-section">
        <Container size="md">
          <div className="mb-8 text-center">
            <h2 className="mb-3 font-serif text-3xl text-foreground">
              Stellt eure Anfrage
            </h2>
            <p className="font-sans text-sm leading-relaxed text-foreground/70">
              Wir melden uns innerhalb von 2 Werktagen mit einem konkreten
              Vorschlag — Termin, Stück, Sitzplan und Menü.
            </p>
          </div>
          <GruppenForm />
        </Container>
      </Section>

      <Section tone="default" spacing="sm" aria-labelledby="gruppen-exklusiv">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/30 bg-[#0c0c0c] p-8 text-center">
            <h2
              id="gruppen-exklusiv"
              className="mb-3 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light"
            >
              Noch mehr Privatsphäre?
            </h2>
            <p className="mb-6 font-serif text-2xl text-foreground">
              Möchtet ihr den Abend ganz exklusiv?
            </p>
            <p className="mx-auto mb-6 max-w-xl font-sans text-sm leading-relaxed text-foreground/70">
              Bucht das ganze Restaurant nur für euch und eure Gäste — ideal für
              Weihnachtsfeiern, grosse Firmenanlässe oder private Events.
            </p>
            <Link
              href="/exklusiv"
              className="inline-flex items-center gap-2 rounded-sm border border-bordeaux-light/40 px-6 py-3 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
            >
              Mehr erfahren <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
