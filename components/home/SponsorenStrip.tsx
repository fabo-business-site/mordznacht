import { Container } from '@/components/ui/Container'
import { Section } from '@/components/ui/Section'
import { SPONSOREN } from '@/lib/content/static'

/**
 * Dezenter Sponsoren-Strip. Nur wenn mindestens ein aktiver Sponsor vorhanden
 * ist, wird die Sektion gerendert.
 */
export function SponsorenStrip() {
  const items = SPONSOREN.filter((s) => s.aktiv)
  if (items.length === 0) return null

  return (
    <Section tone="darker" spacing="sm">
      <Container size="lg">
        <div className="text-center">
          <p className="mb-6 font-sans text-xs uppercase tracking-[0.3em] text-gold/70">
            Mit Unterstützung von
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-8 sm:gap-12">
            {items.map((sponsor) => {
              const content = (
                <span className="font-serif text-lg text-foreground/80 transition-colors hover:text-gold sm:text-xl">
                  {sponsor.name}
                </span>
              )
              return (
                <li key={sponsor.id}>
                  {sponsor.website ? (
                    <a
                      href={sponsor.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      {content}
                    </a>
                  ) : (
                    <span className="inline-flex min-h-[44px] items-center">
                      {content}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </Container>
    </Section>
  )
}
