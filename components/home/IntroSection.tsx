import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'

type IntroProps = {
  eyebrow: string
  titel: string
  text: string
  einlass: string
  einlassNote: string
  beginn: string
  beginnNote: string
  dauer: string
  dauerNote: string
}

/**
 * Einführungs-Sektion. Texte kommen aus der Seiteninhalt-Key-Value-Tabelle
 * und werden von der Page via Props durchgereicht.
 */
export function IntroSection(props: IntroProps) {
  return (
    <Section tone="dark" spacing="md">
      <Container size="md">
        <div className="text-center">
          <Heading
            as="h2"
            size="lg"
            eyebrow={props.eyebrow}
            className="items-center"
          >
            {props.titel}
          </Heading>
          <Divider className="my-8" />
          <p className="mx-auto mb-12 max-w-2xl text-foreground/70">
            {props.text}
          </p>
        </div>
        <dl className="grid gap-10 sm:grid-cols-3 sm:gap-6">
          <InfoBlock label="Einlass" value={props.einlass} note={props.einlassNote} />
          <InfoBlock label="Beginn" value={props.beginn} note={props.beginnNote} />
          <InfoBlock label="Dauer" value={props.dauer} note={props.dauerNote} />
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
      <dt className="mb-3 font-serif text-xl text-bordeaux-light">{label}</dt>
      <dd className="text-foreground/80">{value}</dd>
      <dd className="text-sm text-foreground/60">{note}</dd>
    </div>
  )
}
