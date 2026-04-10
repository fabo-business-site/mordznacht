import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { SHOW_TIMES } from '@/lib/content/static'

/**
 * Einführungs-Sektion mit dem Ablauf des Abends (Einlass/Beginn/Dauer).
 * Zahlen stammen aus Brief Abschnitt 11.
 */
export function IntroSection() {
  return (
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
          <p className="mx-auto mb-12 max-w-2xl text-foreground/70">
            Zwischen den Gängen entspinnt sich ein Theaterstück, an dessen Ende
            ein Mord aufgeklärt werden will. Unsere Ensemble-Mitglieder
            spielen direkt an Ihrem Tisch — Sie sind nicht nur Zuschauer,
            sondern Teil des Abends.
          </p>
        </div>
        <dl className="grid gap-10 sm:grid-cols-3 sm:gap-6">
          <InfoBlock label="Einlass" value={SHOW_TIMES.einlass} note="Empfang mit Apéro" />
          <InfoBlock label="Beginn" value={SHOW_TIMES.beginn} note="Das Stück hebt an" />
          <InfoBlock label="Dauer" value={SHOW_TIMES.dauer} note="Drei Gänge, drei Akte" />
        </dl>
      </Container>
    </Section>
  )
}

function InfoBlock({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note: string
}) {
  return (
    <div className="text-center">
      <dt className="mb-3 font-serif text-xl text-gold">{label}</dt>
      <dd className="text-foreground/80">{value}</dd>
      <dd className="text-sm text-foreground/60">{note}</dd>
    </div>
  )
}
