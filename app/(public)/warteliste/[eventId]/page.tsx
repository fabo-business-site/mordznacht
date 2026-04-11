import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { WartelisteForm } from '@/components/forms/WartelisteForm'
import { getEventById } from '@/lib/airtable'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

type Params = { params: { eventId: string } }

export async function generateMetadata({
  params,
}: Params): Promise<Metadata> {
  const event = await getEventById(params.eventId).catch(() => null)
  if (!event) {
    return { title: "Warteliste — Mord'Z'Nacht" }
  }
  const title = `Warteliste — ${event.stueckName ?? event.name} | Mord'Z'Nacht`
  return {
    title,
    description: `Dieser Termin ist ausverkauft. Trag dich auf die Warteliste ein — wir melden uns, sobald ein Platz frei wird.`,
    alternates: {
      canonical: absoluteUrl(`/warteliste/${params.eventId}`),
    },
    robots: { index: false, follow: true },
    openGraph: {
      title,
      url: absoluteUrl(`/warteliste/${params.eventId}`),
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: 'website',
    },
  }
}

const dateFmt = new Intl.DateTimeFormat('de-CH', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Zurich',
})

export default async function WartelistePage({ params }: Params) {
  const event = await getEventById(params.eventId).catch(() => null)
  if (!event) notFound()

  if (event.status === 'Abgesagt' || event.status === 'Archiv') {
    return (
      <>
        <PageHero
          eyebrow="Warteliste"
          titel="Dieser Termin ist nicht mehr buchbar"
          lead="Der Event wurde abgesagt oder archiviert. Schau dir stattdessen die kommenden Termine an."
        />
        <Section tone="dark" spacing="md">
          <Container size="md">
            <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center">
              <Link
                href="/tickets"
                className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/10"
              >
                Zum Spielplan
              </Link>
            </div>
          </Container>
        </Section>
      </>
    )
  }

  const datumText = event.datum ? dateFmt.format(event.datum) : null
  const titel = event.stueckName ?? event.name

  return (
    <>
      <PageHero
        eyebrow="Ausverkauft"
        titel={`Warteliste — ${titel}`}
        lead="Dieser Termin ist ausverkauft. Trag dich hier ein — sobald ein Platz frei wird, melden wir uns per Mail. Du hast dann 24 Stunden Zeit zu buchen."
      />

      <Section tone="dark" spacing="md">
        <Container size="lg">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
            <aside className="flex flex-col gap-6 font-sans text-sm text-foreground/80">
              <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6">
                <h2 className="mb-3 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
                  Termin
                </h2>
                <p className="font-serif text-xl text-foreground">{titel}</p>
                {datumText ? (
                  <p className="mt-1 text-foreground/80">{datumText}</p>
                ) : null}
                {event.uhrzeit ? (
                  <p className="text-foreground/80">
                    {event.uhrzeit} Uhr
                    {event.einlass ? ` · Einlass ${event.einlass}` : ''}
                  </p>
                ) : null}
                {event.restaurantName ? (
                  <p className="mt-3 text-foreground/70">
                    {event.restaurantName}
                  </p>
                ) : null}
              </div>
              <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6">
                <h3 className="mb-2 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
                  So funktioniert's
                </h3>
                <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-foreground/70">
                  <li>Du trägst dich mit deinen Kontaktdaten ein.</li>
                  <li>Wir bestätigen die Wartelisten-Reservierung per Mail.</li>
                  <li>
                    Sobald ein Platz frei wird, erhältst du eine Mail mit einem
                    Buchungs-Link.
                  </li>
                  <li>Innerhalb von 24 Stunden kannst du buchen.</li>
                </ol>
                <p className="mt-4 text-xs leading-relaxed text-foreground/50">
                  Es fallen keine Kosten an — die Warteliste ist eine reine
                  Interessens-Reservierung.
                </p>
              </div>
              <Link
                href={`/tickets/${event.id}`}
                className="inline-flex items-center gap-2 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:text-bordeaux-light/80"
              >
                Zurück zum Termin <span aria-hidden="true">→</span>
              </Link>
            </aside>
            <div>
              <WartelisteForm eventId={event.id} />
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
