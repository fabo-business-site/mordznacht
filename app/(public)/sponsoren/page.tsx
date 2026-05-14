import type { Metadata } from 'next'
import Image from 'next/image'
import { getAktiveRestaurants, getAktiveSponsoren } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Partner & Restaurants — Mord'Z'Nacht",
  description:
    "Unsere Spielstätten in der Ostschweiz und in Liechtenstein sowie die Partner und Sponsoren, die Mord'Z'Nacht unterstützen.",
  alternates: { canonical: absoluteUrl('/sponsoren') },
  openGraph: {
    title: "Partner & Restaurants — Mord'Z'Nacht",
    description:
      "Unsere Spielstätten in der Ostschweiz und in Liechtenstein sowie die Partner und Sponsoren, die Mord'Z'Nacht unterstützen.",
    url: absoluteUrl('/sponsoren'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default async function SponsorenPage() {
  const [restaurants, sponsoren] = await Promise.all([
    getAktiveRestaurants(),
    getAktiveSponsoren(),
  ])

  return (
    <>
      <PageHero
        eyebrow="Spielstätten & Partner"
        titel="Restaurants & Sponsoren"
        lead="Ohne sie kein Krimidinner: unsere Partnerrestaurants in der Ostschweiz und Liechtenstein sowie die Sponsoren, die uns den Rücken stärken."
      />

      {restaurants.length > 0 ? (
        <Section tone="default" spacing="md" aria-labelledby="spielstaetten">
          <Container size="lg">
            <Heading
              as="h2"
              size="lg"
              eyebrow="Wo gespielt wird"
              className="mb-12"
            >
              <span id="spielstaetten">Unsere Spielstätten</span>
            </Heading>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {restaurants.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col gap-4 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6"
                >
                  {r.logoUrl ? (
                    <Image
                      src={r.logoUrl}
                      alt={r.name}
                      width={160}
                      height={64}
                      className="h-16 w-auto self-start object-contain"
                      sizes="160px"
                    />
                  ) : null}
                  <h3 className="font-serif text-xl text-foreground">
                    {r.name}
                  </h3>
                  {r.adresse || r.ort ? (
                    <p className="font-sans text-sm leading-relaxed text-foreground/70">
                      {r.adresse ? (
                        <>
                          {r.adresse}
                          <br />
                        </>
                      ) : null}
                      {[r.plz, r.ort].filter(Boolean).join(' ')}
                    </p>
                  ) : null}
                  {r.website ? (
                    <a
                      href={r.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-auto inline-flex items-center gap-2 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:text-bordeaux-light/80"
                    >
                      Website besuchen <span aria-hidden="true">→</span>
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      <Section tone="dark" spacing="md" aria-labelledby="partner">
        <Container size="lg">
          <Heading
            as="h2"
            size="lg"
            eyebrow="Danke"
            className="mb-12"
          >
            <span id="partner">Sponsoren & Partner</span>
          </Heading>
          {sponsoren.length === 0 ? (
            <p className="font-sans text-foreground/70">
              Wir freuen uns über jede Unterstützung. Interesse an einer
              Partnerschaft?{' '}
              <a href="/kontakt" className="text-bordeaux-light hover:underline">
                Schreib uns
              </a>
              .
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
              {sponsoren.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-center rounded-2xl border border-bordeaux-light/10 bg-[#0a0a0a] p-6"
                >
                  {s.website ? (
                    <a
                      href={s.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.name}
                      className="block w-full"
                    >
                      {s.logoUrl ? (
                        <Image
                          src={s.logoUrl}
                          alt={s.name}
                          width={160}
                          height={64}
                          className="mx-auto h-16 w-auto object-contain opacity-80 transition hover:opacity-100"
                          sizes="160px"
                        />
                      ) : (
                        <span className="block text-center font-serif text-foreground">
                          {s.name}
                        </span>
                      )}
                    </a>
                  ) : s.logoUrl ? (
                    <Image
                      src={s.logoUrl}
                      alt={s.name}
                      width={160}
                      height={64}
                      className="mx-auto h-16 w-auto object-contain opacity-80"
                      sizes="160px"
                    />
                  ) : (
                    <span className="block text-center font-serif text-foreground">
                      {s.name}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>
    </>
  )
}
