import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Section } from '@/components/ui/Section'

/**
 * Hero-Bereich der Startseite.
 *
 * Der Text (Titel, Untertitel, Button-Label/Link) wird in Schritt 15
 * (CMS-Startseite, Key-Value Tabelle "Seiteninhalt") austauschbar. Aktuell
 * statisch gemäss Projektbrief.
 *
 * Ein Hero-Bild kommt sobald das Asset in Cloudinary liegt — dann
 * next/image mit sizes-Attribut für Mobile/Desktop-Varianten.
 */
export function HeroSection() {
  return (
    <Section spacing="lg" className="relative overflow-hidden">
      {/* Dekorativer Gradient statt echtem Bild — wird in Schritt 15 ersetzt */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,26,26,0.18),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(201,168,76,0.08),transparent_60%)]"
      />
      <Container size="md" className="relative text-center">
        <p className="mb-4 font-sans text-xs uppercase tracking-[0.3em] text-gold sm:text-sm">
          Krimidinner-Theater
        </p>
        <h1 className="mb-6 font-serif text-5xl leading-tight text-foreground sm:text-7xl">
          Mord&apos;Z&apos;Nacht
        </h1>
        <Divider width="md" className="mb-6" />
        <p className="mx-auto mb-10 max-w-2xl text-base text-foreground/80 sm:text-lg">
          Ein Abend voller Spannung, Genuss und Mysterium. Live-Theater und
          Drei-Gang-Dinner in ausgewählten Restaurants der{' '}
          <strong className="text-foreground">Ostschweiz</strong>, in{' '}
          <strong className="text-foreground">Liechtenstein</strong> und im{' '}
          <strong className="text-foreground">Rheintal</strong>.
        </p>
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button href="/tickets" variant="primary" size="lg">
            Tickets sichern
          </Button>
          <Button href="/stuecke" variant="secondary" size="lg">
            Stücke entdecken
          </Button>
        </div>
      </Container>
    </Section>
  )
}
