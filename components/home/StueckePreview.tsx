import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { STUECKE } from '@/lib/content/static'

/**
 * Preview der sechs aktuellen Stücke. Jede Karte verlinkt auf die Stück-
 * Detailseite /stuecke/[slug] (Seite entsteht in Schritt 8).
 */
export function StueckePreview() {
  const items = STUECKE.filter((s) => s.status === 'aktiv')

  return (
    <Section spacing="md">
      <Container size="xl">
        <div className="mb-10 text-center sm:mb-14">
          <Heading
            as="h2"
            size="lg"
            eyebrow="Sechs Stücke"
            className="items-center"
          >
            Das aktuelle Repertoire
          </Heading>
          <Divider className="mt-8" />
        </div>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((stueck, index) => (
            <li key={stueck.id}>
              <Link
                href={`/stuecke/${stueck.slug}`}
                className="group flex h-full flex-col justify-between border border-gold/15 bg-[#0c0c0c] p-6 transition-colors hover:border-gold/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div>
                  <p className="mb-4 font-sans text-xs uppercase tracking-[0.25em] text-gold/70">
                    Akt {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="font-serif text-xl leading-snug text-foreground transition-colors group-hover:text-gold sm:text-2xl">
                    {stueck.titel}
                  </h3>
                </div>
                <p className="mt-6 inline-flex items-center gap-2 font-sans text-sm text-foreground/60 transition-colors group-hover:text-gold">
                  Mehr erfahren
                  <span aria-hidden="true">→</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-12 flex justify-center">
          <Button href="/stuecke" variant="secondary">
            Alle Stücke
          </Button>
        </div>
      </Container>
    </Section>
  )
}
