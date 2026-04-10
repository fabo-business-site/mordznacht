import type { Metadata } from 'next'
import Link from 'next/link'
import { getAktiveFaq, getSeiteninhalt } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { KontaktForm } from '@/components/forms/KontaktForm'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Kontakt — Mord'Z'Nacht",
  description:
    "Häufige Fragen und Kontaktformular — für Tickets, private Anlässe, Presse und Kooperationen bei Mord'Z'Nacht.",
  alternates: { canonical: absoluteUrl('/kontakt') },
  openGraph: {
    title: "Kontakt — Mord'Z'Nacht",
    description:
      "Nimm Kontakt mit dem Mord'Z'Nacht-Ensemble auf — für Tickets, Gruppen, Presse und Kooperationen.",
    url: absoluteUrl('/kontakt'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default async function KontaktPage() {
  const [faq, seiteninhalt] = await Promise.all([
    getAktiveFaq(),
    getSeiteninhalt(),
  ])

  const email = seiteninhalt['kontakt_email'] ?? 'info@mordznacht.com'
  const telefon = seiteninhalt['kontakt_telefon'] ?? ''
  const adresse = seiteninhalt['kontakt_adresse'] ?? ''

  return (
    <>
      <PageHero
        eyebrow="Wir sind für dich da"
        titel="Kontakt"
        lead="Bevor du schreibst: vielleicht ist deine Frage schon unten beantwortet. Falls nicht — das Formular ist in 2 Minuten ausgefüllt."
      />

      {faq.length > 0 ? (
        <Section tone="default" spacing="md" aria-labelledby="kontakt-faq">
          <Container size="md">
            <h2
              id="kontakt-faq"
              className="mb-8 text-center font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light sm:text-sm"
            >
              Häufige Fragen
            </h2>
            <ul className="flex flex-col gap-3">
              {faq.map((item) => (
                <li key={item.id}>
                  <details className="group rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] transition-colors open:border-bordeaux-light/40">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-serif text-lg text-foreground hover:text-bordeaux-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60">
                      <span>{item.frage}</span>
                      <span
                        aria-hidden="true"
                        className="text-2xl text-bordeaux-light transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <div className="border-t border-bordeaux-light/10 px-5 pb-5 pt-4 font-sans text-sm leading-relaxed text-foreground/80">
                      <p className="whitespace-pre-line">{item.antwort}</p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
            <div className="mt-12 flex flex-col items-center gap-4 text-center">
              <p className="font-serif text-xl text-foreground">
                Deine Frage ist nicht dabei?
              </p>
              <Button href="#kontakt-formular" variant="primary">
                Nachricht schreiben
              </Button>
            </div>
          </Container>
        </Section>
      ) : null}

      <Section tone="dark" spacing="md" id="kontakt-formular-section">
        <Container size="lg">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
            <aside className="flex flex-col gap-6 font-sans text-sm text-foreground/80">
              <div>
                <h2 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
                  Direkt erreichen
                </h2>
                <a
                  href={`mailto:${email}`}
                  className="block font-serif text-lg text-foreground hover:text-bordeaux-light"
                >
                  {email}
                </a>
                {telefon ? (
                  <a
                    href={`tel:${telefon.replace(/\s+/g, '')}`}
                    className="mt-1 block font-serif text-lg text-foreground hover:text-bordeaux-light"
                  >
                    {telefon}
                  </a>
                ) : null}
              </div>
              {adresse ? (
                <div>
                  <h2 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
                    Adresse
                  </h2>
                  <p className="whitespace-pre-line leading-relaxed">
                    {adresse}
                  </p>
                </div>
              ) : null}
              <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
                <h3 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
                  Ab 10 Personen
                </h3>
                <p className="mb-3 text-xs leading-relaxed text-foreground/70">
                  Für Gruppen, Firmenanlässe und Vereinsabende bieten wir einen
                  eigenen Anfrage-Prozess mit individueller Betreuung.
                </p>
                <Link
                  href="/gruppen"
                  className="inline-flex items-center gap-2 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:text-bordeaux-light/80"
                >
                  Gruppenanfrage <span aria-hidden="true">→</span>
                </Link>
              </div>
              <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
                <h3 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
                  Exklusiv buchen
                </h3>
                <p className="mb-3 text-xs leading-relaxed text-foreground/70">
                  Das ganze Restaurant nur für dich und deine Gäste — ideal für
                  Weihnachtsfeiern und private Events.
                </p>
                <Link
                  href="/exklusiv"
                  className="inline-flex items-center gap-2 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:text-bordeaux-light/80"
                >
                  Exklusiv-Anfrage <span aria-hidden="true">→</span>
                </Link>
              </div>
              <p className="text-xs leading-relaxed text-foreground/50">
                Wir antworten in der Regel innerhalb von 1–2 Werktagen.
              </p>
            </aside>
            <div>
              <KontaktForm />
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
