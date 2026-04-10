import type { Metadata } from 'next'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { ExklusivForm } from '@/components/forms/ExklusivForm'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Exklusiv buchen — das ganze Restaurant | Mord'Z'Nacht",
  description:
    "Bucht das ganze Restaurant exklusiv für euch und eure Gäste — Weihnachtsfeier, Firmenanlass oder Privat-Event als Krimidinner bei Mord'Z'Nacht.",
  alternates: { canonical: absoluteUrl('/exklusiv') },
  openGraph: {
    title: "Exklusiv buchen — das ganze Restaurant | Mord'Z'Nacht",
    description:
      "Das ganze Restaurant nur für euch — Krimidinner exklusiv für Firmen, Weihnachtsfeiern und private Events.",
    url: absoluteUrl('/exklusiv'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

const HIGHLIGHTS = [
  {
    titel: 'Das ganze Restaurant',
    text: 'Exklusive Nutzung aller Tische und Räumlichkeiten — keine fremden Gäste, nur ihr und euer Ensemble.',
  },
  {
    titel: 'Individuelle Stückwahl',
    text: 'Wählt aus unserem Repertoire — oder wir passen ein Stück auf eure Firma, euer Team oder euren Anlass an.',
  },
  {
    titel: 'Flexible Termine',
    text: 'Auch an Tagen und Zeiten, die nicht im öffentlichen Spielplan stehen — Mittag, früher Abend, Sonntag.',
  },
  {
    titel: 'Komplettes Paket',
    text: 'Krimidinner, mehrgängiges Menü, Getränke, Ensemble, Technik — ein Ansprechpartner für alles.',
  },
  {
    titel: 'Branding-Optionen',
    text: 'Firmenlogo auf Menükarten, personalisierte Einladungen, Begrüssung durch Ensemble — alles möglich.',
  },
  {
    titel: 'Persönliche Beratung',
    text: 'Vor der Anfrage unsicher? Ruft an oder schreibt — wir beraten gerne unverbindlich.',
  },
]

export default function ExklusivPage() {
  return (
    <>
      <PageHero
        eyebrow="Das ganze Restaurant für euch"
        titel="Exklusiv buchen"
        lead="Ob Weihnachtsfeier, Firmenanlass oder privates Event — bucht das gesamte Restaurant exklusiv und erlebt einen Krimiabend, der perfekt auf euch zugeschnitten ist."
      />

      <Section tone="default" spacing="md" aria-labelledby="exklusiv-highlights">
        <Container size="lg">
          <h2
            id="exklusiv-highlights"
            className="mb-10 text-center font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light sm:text-sm"
          >
            Was im Exklusiv-Paket enthalten ist
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map((h) => (
              <li
                key={h.titel}
                className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6"
              >
                <h3 className="mb-2 font-serif text-xl text-bordeaux-light">{h.titel}</h3>
                <p className="font-sans text-sm leading-relaxed text-foreground/80">
                  {h.text}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="dark" spacing="md" id="exklusiv-formular-section">
        <Container size="md">
          <div className="mb-8 text-center">
            <h2 className="mb-3 font-serif text-3xl text-foreground">
              Unverbindliche Anfrage stellen
            </h2>
            <p className="font-sans text-sm leading-relaxed text-foreground/70">
              Wir melden uns innerhalb von 2 Werktagen mit einem konkreten
              Angebot — Termin, Stück, Menü und Kostenrahmen.
            </p>
          </div>
          <ExklusivForm />
        </Container>
      </Section>
    </>
  )
}
