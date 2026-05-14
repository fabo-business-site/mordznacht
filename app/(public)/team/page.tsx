import type { Metadata } from 'next'
import Image from 'next/image'
import { getAktiveSchauspieler, getAktiveTeamMitglieder } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import { BreadcrumbJsonLd } from '@/components/seo/BreadcrumbJsonLd'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Team & Ensemble — Mord'Z'Nacht",
  description:
    "Die Menschen hinter Mord'Z'Nacht: Ensemble, Autorinnen und Autoren sowie der Vorstand des schweizerdeutschen Krimidinner-Theaters.",
  alternates: { canonical: absoluteUrl('/team') },
  openGraph: {
    title: "Team & Ensemble — Mord'Z'Nacht",
    description:
      'Das Ensemble, die Autoren und der Vorstand hinter den Krimidinner-Abenden in der Ostschweiz und Liechtenstein.',
    url: absoluteUrl('/team'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default async function TeamPage() {
  const [schauspieler, team] = await Promise.all([
    getAktiveSchauspieler(),
    getAktiveTeamMitglieder(),
  ])

  const autoren = team.filter((m) => m.kategorie === 'autor')
  const vorstand = team.filter((m) => m.kategorie === 'vorstand')
  const organisation = team.filter((m) => m.kategorie === 'organisator')

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: 'Start', path: '/' },
          { name: 'Team', path: '/team' },
        ]}
      />

      <PageHero
        eyebrow="Wer steckt dahinter"
        titel="Team & Ensemble"
        lead="Mord'Z'Nacht ist ein Verein aus passionierten Menschen — auf und hinter der Bühne. Hier lernst du sie kennen."
      />

      {schauspieler.length > 0 ? (
        <Section tone="default" spacing="md" aria-labelledby="ensemble">
          <Container size="lg">
            <Heading
              as="h2"
              size="lg"
              eyebrow="Auf der Bühne"
              className="mb-12"
            >
              <span id="ensemble">Ensemble</span>
            </Heading>
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {schauspieler.map((person) => (
                <li
                  key={person.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]"
                >
                  {person.profilbildUrl ? (
                    <Image
                      src={person.profilbildUrl}
                      alt={`${person.vorname} ${person.nachname}`}
                      width={600}
                      height={800}
                      className="aspect-[3/4] w-full object-cover"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="aspect-[3/4] w-full bg-gradient-to-br from-bordeaux/30 to-[#0a0a0a]"
                    />
                  )}
                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <h3 className="font-serif text-xl text-foreground">
                      {person.vorname} {person.nachname}
                    </h3>
                    {person.rollenBeschreibung ? (
                      <p className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
                        {person.rollenBeschreibung}
                      </p>
                    ) : null}
                    {person.bio ? (
                      <p className="whitespace-pre-line font-sans text-sm leading-relaxed text-foreground/70">
                        {person.bio}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {autoren.length > 0 ? (
        <Section tone="dark" spacing="md" aria-labelledby="autoren">
          <Container size="lg">
            <Heading
              as="h2"
              size="lg"
              eyebrow="Die Feder hinter dem Mord"
              className="mb-12"
            >
              <span id="autoren">Autorinnen & Autoren</span>
            </Heading>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {autoren.map((m) => (
                <TeamCard key={m.id} person={m} />
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {vorstand.length > 0 ? (
        <Section tone="default" spacing="md" aria-labelledby="vorstand">
          <Container size="lg">
            <Heading
              as="h2"
              size="lg"
              eyebrow="Vereinsführung"
              className="mb-12"
            >
              <span id="vorstand">Vorstand</span>
            </Heading>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vorstand.map((m) => (
                <TeamCard key={m.id} person={m} />
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {organisation.length > 0 ? (
        <Section tone="dark" spacing="md" aria-labelledby="organisation">
          <Container size="lg">
            <Heading
              as="h2"
              size="lg"
              eyebrow="Hinter der Bühne"
              className="mb-12"
            >
              <span id="organisation">Organisation & Technik</span>
            </Heading>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {organisation.map((m) => (
                <TeamCard key={m.id} person={m} />
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}
    </>
  )
}

function TeamCard({
  person,
}: {
  person: {
    id: string
    vorname: string
    nachname: string
    funktion: string | null
    bio: string | null
    fotoUrl: string | null
  }
}) {
  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6">
      <div className="flex items-center gap-4">
        {person.fotoUrl ? (
          <Image
            src={person.fotoUrl}
            alt={`${person.vorname} ${person.nachname}`}
            width={64}
            height={64}
            className="h-16 w-16 rounded-full object-cover"
            sizes="64px"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-16 w-16 rounded-full bg-gradient-to-br from-bordeaux/40 to-[#0a0a0a]"
          />
        )}
        <div>
          <h3 className="font-serif text-lg text-foreground">
            {person.vorname} {person.nachname}
          </h3>
          {person.funktion ? (
            <p className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
              {person.funktion}
            </p>
          ) : null}
        </div>
      </div>
      {person.bio ? (
        <p className="whitespace-pre-line font-sans text-sm leading-relaxed text-foreground/70">
          {person.bio}
        </p>
      ) : null}
    </li>
  )
}
