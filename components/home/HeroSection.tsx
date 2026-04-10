import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Section } from '@/components/ui/Section'

type HeroProps = {
  eyebrow: string
  titel: string
  untertitel: string
  primaryText: string
  primaryHref: string
  secondaryText: string
  secondaryHref: string
}

/**
 * Hero-Bereich der Startseite. Texte kommen aus der Airtable-Tabelle
 * Seiteninhalt (CMS-Zusatz) und werden über Props durchgereicht.
 */
export function HeroSection(props: HeroProps) {
  return (
    <Section spacing="lg" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,26,26,0.18),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(201,168,76,0.08),transparent_60%)]"
      />
      <Container size="md" className="relative text-center">
        <p className="mb-4 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light sm:text-sm">
          {props.eyebrow}
        </p>
        <h1 className="mb-6 font-serif text-5xl leading-tight text-foreground sm:text-7xl">
          {props.titel}
        </h1>
        <Divider width="md" className="mb-6" />
        <p className="mx-auto mb-10 max-w-2xl text-base text-foreground/80 sm:text-lg">
          {props.untertitel}
        </p>
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button href={props.primaryHref} variant="primary" size="lg">
            {props.primaryText}
          </Button>
          <Button href={props.secondaryHref} variant="secondary" size="lg">
            {props.secondaryText}
          </Button>
        </div>
      </Container>
    </Section>
  )
}
