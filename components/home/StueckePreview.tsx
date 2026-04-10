import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import type { Stueck } from '@/lib/airtable/content'

/**
 * Preview der Stücke. Nimmt die Liste als Prop entgegen — die Page lädt
 * aus Airtable und übergibt.
 */
export function StueckePreview({ stuecke }: { stuecke: Stueck[] }) {
  if (stuecke.length === 0) {
    return null
  }

  return (
    <Section spacing="md">
      <Container size="xl">
        <div className="mb-10 text-center sm:mb-14">
          <Heading
            as="h2"
            size="lg"
            eyebrow={`${stuecke.length} Stücke`}
            className="items-center"
          >
            Das aktuelle Repertoire
          </Heading>
          <Divider className="mt-8" />
        </div>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stuecke.map((stueck, index) => (
            <li key={stueck.id}>
              <Link
                href={`/stuecke/${stueck.slug}`}
                className="group flex h-full flex-col justify-between border border-bordeaux-light/15 bg-[#0c0c0c] p-6 transition-colors hover:border-bordeaux-light/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div>
                  <p className="mb-4 font-sans text-xs uppercase tracking-[0.25em] text-bordeaux-light/70">
                    Akt {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="font-serif text-xl leading-snug text-foreground transition-colors group-hover:text-bordeaux-light sm:text-2xl">
                    {stueck.titel}
                  </h3>
                  {stueck.kurzbeschreibung ? (
                    <p className="mt-3 line-clamp-3 text-sm text-foreground/70">
                      {stueck.kurzbeschreibung}
                    </p>
                  ) : null}
                </div>
                <p className="mt-6 inline-flex items-center gap-2 font-sans text-sm text-foreground/60 transition-colors group-hover:text-bordeaux-light">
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
