import type { Metadata } from 'next'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { GutscheinKaufForm } from '@/components/forms/GutscheinKaufForm'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Gutschein kaufen — Mord'Z'Nacht",
  description:
    "Verschenke einen Krimidinner-Abend: Online-Gutschein von Mord'Z'Nacht. Flexibel einlösbar für jedes Stück und jeden Termin.",
  alternates: { canonical: absoluteUrl('/gutscheine/kaufen') },
  openGraph: {
    title: "Gutschein kaufen — Mord'Z'Nacht",
    url: absoluteUrl('/gutscheine/kaufen'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function GutscheinKaufenPage() {
  return (
    <>
      <PageHero
        eyebrow="Das perfekte Geschenk"
        titel="Gutschein kaufen"
        lead="Schenke einen unvergesslichen Krimi-Dinner-Abend. Der Gutschein ist flexibel einlösbar — für jedes Stück, jede Spielstätte und jeden Termin auf unserem Spielplan."
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <GutscheinKaufForm />
        </Container>
      </Section>
    </>
  )
}
