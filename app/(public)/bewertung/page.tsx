import type { Metadata } from 'next'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { BewertungForm } from '@/components/forms/BewertungForm'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

type Search = { event?: string; buchung?: string; quelle?: string }

export const metadata: Metadata = {
  title: "Deine Bewertung — Mord'Z'Nacht",
  description:
    "Dein Feedback zum Krimidinner-Abend bei Mord'Z'Nacht. Zwei Minuten, vier Kategorien — und hilf uns besser zu werden.",
  alternates: { canonical: absoluteUrl('/bewertung') },
  robots: { index: false, follow: false },
  openGraph: {
    title: "Deine Bewertung — Mord'Z'Nacht",
    description:
      "Zwei Minuten Feedback zu deinem Mord'Z'Nacht-Abend.",
    url: absoluteUrl('/bewertung'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function BewertungPage({
  searchParams,
}: {
  searchParams: Search
}) {
  const quelleRaw = searchParams.quelle
  const quelle =
    quelleRaw === 'mail' || quelleRaw === 'dashboard' ? quelleRaw : 'qr_code'

  return (
    <>
      <PageHero
        eyebrow="Zwei Minuten, die uns helfen"
        titel="Deine Bewertung"
        lead="Wie war dein Abend bei uns? Bewerte vier Kategorien mit 1–5 Sternen und hinterlasse optional einen Kommentar. Nach kurzer Moderation erscheint dein Feedback auf der öffentlichen Übersicht."
      />

      <Section tone="dark" spacing="md">
        <Container size="md">
          <BewertungForm
            eventId={searchParams.event}
            buchungId={searchParams.buchung}
            quelle={quelle}
          />
        </Container>
      </Section>
    </>
  )
}
