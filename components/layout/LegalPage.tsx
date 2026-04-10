import { getRechtlicherText } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'

type LegalKey = 'impressum' | 'datenschutz' | 'agb' | 'stornierung'

/**
 * Gemeinsamer Renderer für die vier rechtlichen Seiten.
 * Lädt den Inhalt aus Airtable (Rechtliche_Texte) und rendert ihn als
 * einfachen Text-Block. Zeilenumbrüche bleiben erhalten.
 */
export async function LegalPage({
  titel,
  eyebrow,
  recKey,
  lead,
}: {
  titel: string
  eyebrow: string
  recKey: LegalKey
  lead?: string
}) {
  const inhalt = await getRechtlicherText(recKey)

  return (
    <>
      <PageHero eyebrow={eyebrow} titel={titel} lead={lead} />
      <Section tone="default" spacing="md">
        <Container size="md">
          {inhalt ? (
            <div className="font-sans text-base leading-relaxed text-foreground/85">
              {inhalt.split(/\n{2,}/).map((para, i) => (
                <p key={i} className="mb-5 whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          ) : (
            <p className="font-sans text-foreground/70">
              Dieser Text wird derzeit überarbeitet. Bitte kontaktiere uns
              direkt unter{' '}
              <a
                href="mailto:info@mordznacht.com"
                className="text-bordeaux-light hover:underline"
              >
                info@mordznacht.com
              </a>
              .
            </p>
          )}
        </Container>
      </Section>
    </>
  )
}
