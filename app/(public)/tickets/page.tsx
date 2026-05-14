import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'
import { getEinstellungen, getKommendeEvents, getNumber } from '@/lib/airtable'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 120

export const metadata: Metadata = {
  title: "Tickets — Mord'Z'Nacht",
  description:
    "Tickets für die Krimidinner-Abende von Mord'Z'Nacht in der Ostschweiz und Liechtenstein. Alle aktuellen Termine und freien Plätze.",
  alternates: { canonical: absoluteUrl('/tickets') },
  openGraph: {
    title: "Tickets — Mord'Z'Nacht",
    description:
      "Alle kommenden Krimidinner-Abende mit verfügbaren Plätzen.",
    url: absoluteUrl('/tickets'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

const dateFmt = new Intl.DateTimeFormat('de-CH', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Zurich',
})

function chf(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 0,
  }).format(n)
}

export default async function TicketsPage() {
  const [events, einstellungen] = await Promise.all([
    getKommendeEvents().catch(() => []),
    getEinstellungen().catch(() => ({})),
  ])
  const knappSchwelle = getNumber(einstellungen, 'warteliste_knapp_schwelle')

  return (
    <>
      <PageHero
        eyebrow="Spielplan"
        titel="Tickets"
        lead="Alle kommenden Krimidinner-Abende. Wähle ein Datum, sichere dir deinen Platz und freue dich auf einen Abend, an dem du selbst zum Ermittler wirst."
      />

      <Section tone="dark" spacing="md">
        <Container size="lg">
          {events.length === 0 ? (
            <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-10 text-center">
              <p className="font-serif text-2xl text-foreground">
                Aktuell sind keine Termine verfügbar.
              </p>
              <p className="mt-3 font-sans text-sm text-foreground/70">
                Trag dich in unseren Newsletter ein — wir benachrichtigen
                dich sobald neue Abende veröffentlicht werden.
              </p>
              <div className="mt-6">
                <Button href="/kontakt" variant="secondary">
                  Anfrage senden
                </Button>
              </div>
            </div>
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => {
                const ausverkauft =
                  e.status === 'Ausverkauft' || e.kontingentVerfuegbar <= 0
                const wenige =
                  !ausverkauft &&
                  e.kontingentVerfuegbar > 0 &&
                  e.kontingentVerfuegbar <= knappSchwelle
                const verkauftProzent =
                  e.kontingentGesamt > 0
                    ? Math.round(
                        ((e.kontingentGesamt - e.kontingentVerfuegbar) /
                          e.kontingentGesamt) *
                          100,
                      )
                    : 0
                const beliebt = !ausverkauft && !wenige && verkauftProzent > 50
                return (
                  <li
                    key={e.id}
                    className="flex flex-col rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 transition-colors hover:border-bordeaux-light/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-text">
                        {e.datum ? dateFmt.format(e.datum) : 'Datum folgt'}
                      </span>
                      {ausverkauft ? (
                        <span className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/20 px-2 py-0.5 font-sans text-[10px] uppercase tracking-wider text-bordeaux-light">
                          Ausverkauft
                        </span>
                      ) : wenige ? (
                        <span className="rounded-sm border border-bordeaux-light/40 px-2 py-0.5 font-sans text-[10px] uppercase tracking-wider text-bordeaux-light">
                          Letzte Plätze
                        </span>
                      ) : beliebt ? (
                        <span className="rounded-sm border border-foreground/20 px-2 py-0.5 font-sans text-[10px] uppercase tracking-wider text-foreground/70">
                          {verkauftProzent}% gebucht
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-3 font-serif text-2xl text-foreground">
                      {e.stueckName ?? e.name}
                    </h2>
                    {e.restaurantName ? (
                      <p className="mt-1 font-sans text-sm text-foreground/70">
                        {e.restaurantName}
                      </p>
                    ) : null}
                    <dl className="mt-4 grid grid-cols-2 gap-3 font-sans text-xs text-foreground/70">
                      <div>
                        <dt className="uppercase tracking-wider text-foreground/50">
                          Einlass
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {e.einlass ?? '18:30'}
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-wider text-foreground/50">
                          Beginn
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {e.uhrzeit ?? '19:00'}
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-wider text-foreground/50">
                          Preis
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {chf(e.preisProPerson)} pro Person
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-wider text-foreground/50">
                          Verfügbar
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {e.kontingentVerfuegbar} Plätze
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-6 flex flex-col gap-2">
                      {!ausverkauft ? (
                        <Button
                          href={`/tickets/${e.id}/checkout`}
                          variant="primary"
                          fullWidth
                          aria-label={`Tickets buchen: ${e.stueckName ?? e.name}`}
                        >
                          Tickets buchen
                        </Button>
                      ) : (
                        <Button
                          href={`/warteliste/${e.id}`}
                          variant="secondary"
                          fullWidth
                        >
                          Warteliste
                        </Button>
                      )}
                      <Link
                        href={`/tickets/${e.id}`}
                        className="inline-flex items-center justify-center rounded-sm border border-bordeaux-light/40 px-4 py-3 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
                        aria-label={`Details ansehen: ${e.stueckName ?? e.name}`}
                      >
                        Details ansehen
                      </Link>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="mt-12 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 text-center">
            <p className="font-serif text-xl text-foreground">
              Mit 10 oder mehr Personen?
            </p>
            <p className="mt-2 font-sans text-sm text-foreground/70">
              Für Gruppen, Firmen- und Vereinsanlässe bieten wir einen
              eigenen Anfrage-Prozess.
            </p>
            <div className="mt-4">
              <Button href="/gruppen" variant="secondary">
                Gruppenanfrage stellen
              </Button>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
