import type { Metadata } from 'next'
import { getSeiteninhalt } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { KontaktForm } from '@/components/forms/KontaktForm'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Kontakt — Mord'Z'Nacht",
  description:
    "Kontaktiere Mord'Z'Nacht — für Fragen zu Tickets, Gutscheinen, privaten Anlässen und Kooperationen. Krimidinner in der Ostschweiz und Liechtenstein.",
  alternates: { canonical: absoluteUrl('/kontakt') },
  openGraph: {
    title: "Kontakt — Mord'Z'Nacht",
    description:
      'Nimm Kontakt mit dem Mord\'Z\'Nacht-Ensemble auf — für Tickets, private Anlässe und Kooperationen.',
    url: absoluteUrl('/kontakt'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default async function KontaktPage() {
  const seiteninhalt = await getSeiteninhalt()
  const email = seiteninhalt['kontakt_email'] ?? 'info@mordznacht.com'
  const telefon = seiteninhalt['kontakt_telefon'] ?? ''
  const adresse = seiteninhalt['kontakt_adresse'] ?? ''
  const oeffnungszeiten = seiteninhalt['kontakt_oeffnungszeiten'] ?? ''

  return (
    <>
      <PageHero
        eyebrow="Schreib uns"
        titel="Kontakt"
        lead="Fragen zu Tickets, Gutscheinen, privaten Anlässen oder Kooperationen? Wir freuen uns auf deine Nachricht."
      />

      <Section tone="default" spacing="md">
        <Container size="lg">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
            <aside className="flex flex-col gap-6 font-sans text-sm text-foreground/80">
              <div>
                <h2 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-gold">
                  E-Mail
                </h2>
                <a
                  href={`mailto:${email}`}
                  className="font-serif text-lg text-foreground hover:text-gold"
                >
                  {email}
                </a>
              </div>
              {telefon ? (
                <div>
                  <h2 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-gold">
                    Telefon
                  </h2>
                  <a
                    href={`tel:${telefon.replace(/\s+/g, '')}`}
                    className="font-serif text-lg text-foreground hover:text-gold"
                  >
                    {telefon}
                  </a>
                </div>
              ) : null}
              {adresse ? (
                <div>
                  <h2 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-gold">
                    Adresse
                  </h2>
                  <p className="whitespace-pre-line leading-relaxed">
                    {adresse}
                  </p>
                </div>
              ) : null}
              {oeffnungszeiten ? (
                <div>
                  <h2 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-gold">
                    Erreichbarkeit
                  </h2>
                  <p className="whitespace-pre-line leading-relaxed">
                    {oeffnungszeiten}
                  </p>
                </div>
              ) : null}
              <div className="rounded-2xl border border-gold/15 bg-[#0c0c0c] p-5 text-xs leading-relaxed text-foreground/60">
                Wir antworten in der Regel innerhalb von 2 Werktagen. Für
                dringende Fragen zu einem bestehenden Ticket gib bitte die
                Buchungsnummer an.
              </div>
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
