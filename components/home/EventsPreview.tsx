import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'

/**
 * Events-Preview. Real-Daten kommen aus Airtable-Tabelle "Events" (Schritt 7).
 * Solange keine Daten da sind, wird ein dezenter Hinweis gerendert statt
 * erfundener Termine.
 *
 * Die Komponente akzeptiert bereits ein `events`-Prop in der späteren Form,
 * damit der Page-Code nicht umgeschrieben werden muss, wenn wir auf Airtable
 * umstellen.
 */
type EventItem = {
  id: string
  titel: string
  datum: string
  uhrzeit: string
  restaurant: string
  ort?: string
  preis: number
}

export function EventsPreview({ events = [] }: { events?: EventItem[] }) {
  return (
    <Section tone="darker" spacing="md">
      <Container size="xl">
        <div className="mb-10 text-center sm:mb-14">
          <Heading
            as="h2"
            size="lg"
            eyebrow="Nächste Termine"
            className="items-center"
          >
            Reservieren Sie Ihren Platz
          </Heading>
          <Divider className="mt-8" />
        </div>

        {events.length === 0 ? (
          <div className="mx-auto max-w-2xl border border-bordeaux-light/15 bg-[#0c0c0c] px-6 py-10 text-center">
            <p className="mb-3 font-serif text-xl text-bordeaux-light">
              Neue Termine in Vorbereitung
            </p>
            <p className="text-foreground/70">
              Sobald die nächsten Vorstellungen feststehen, erscheinen sie
              direkt an dieser Stelle. Abonnieren Sie uns auf Instagram oder
              Facebook, um als Erste informiert zu sein.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button href="/tickets" variant="primary">
                Alle Termine ansehen
              </Button>
              <Button href="/kontakt" variant="secondary">
                Private Buchung anfragen
              </Button>
            </div>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex h-full flex-col border border-bordeaux-light/15 bg-[#0c0c0c] p-6"
              >
                <p className="font-sans text-xs uppercase tracking-[0.25em] text-bordeaux-light">
                  {event.datum} · {event.uhrzeit}
                </p>
                <h3 className="mt-3 font-serif text-xl text-foreground">
                  {event.titel}
                </h3>
                <p className="mt-2 text-sm text-foreground/70">
                  {event.restaurant}
                  {event.ort ? `, ${event.ort}` : ''}
                </p>
                <p className="mt-auto pt-6 font-sans text-sm text-foreground/80">
                  ab CHF {event.preis}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </Section>
  )
}
