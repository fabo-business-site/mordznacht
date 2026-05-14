import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/LegalPage'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Datenschutz — Mord'Z'Nacht",
  description: "Datenschutzerklärung von Mord'Z'Nacht — wie wir mit personenbezogenen Daten umgehen.",
  alternates: { canonical: absoluteUrl('/datenschutz') },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Datenschutz — Mord'Z'Nacht",
    description: "Datenschutzerklärung von Mord'Z'Nacht — wie wir mit personenbezogenen Daten umgehen.",
    url: absoluteUrl('/datenschutz'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function DatenschutzPage() {
  return (
    <LegalPage
      titel="Datenschutz"
      eyebrow="Rechtliches"
      recKey="datenschutz"
      lead="Wie wir mit deinen Daten umgehen — transparent, DSGVO-konform und nur soweit nötig."
    />
  )
}
