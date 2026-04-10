import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'

/**
 * Wiederverwendbare "In Vorbereitung"-Seite für Features, die im aktuellen
 * Build-Schritt noch nicht fertiggestellt sind (z.B. Shop, Tickets,
 * Gutscheine, Fotos). Hält die Navigation vollständig ohne tote Links.
 */
export function ComingSoon({
  titel,
  eyebrow,
  lead,
  hinweis,
}: {
  titel: string
  eyebrow: string
  lead?: string
  hinweis?: string
}) {
  return (
    <>
      <PageHero eyebrow={eyebrow} titel={titel} lead={lead}>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Button href="/stuecke" variant="primary">
            Unsere Stücke entdecken
          </Button>
          <Button href="/kontakt" variant="secondary">
            Kontakt aufnehmen
          </Button>
        </div>
      </PageHero>
      <Section tone="default" spacing="md">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-8 text-center">
            <p className="font-sans text-base leading-relaxed text-foreground/80">
              {hinweis ??
                'Dieser Bereich befindet sich in Vorbereitung. Bleib in Kontakt — wir informieren dich, sobald es losgeht.'}
            </p>
          </div>
        </Container>
      </Section>
    </>
  )
}
