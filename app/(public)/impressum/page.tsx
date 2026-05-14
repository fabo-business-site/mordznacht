import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/LegalPage'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Impressum — Mord'Z'Nacht",
  description: "Impressum und Anbieterkennzeichnung von Mord'Z'Nacht.",
  alternates: { canonical: absoluteUrl('/impressum') },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Impressum — Mord'Z'Nacht",
    description: "Impressum und Anbieterkennzeichnung von Mord'Z'Nacht.",
    url: absoluteUrl('/impressum'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function ImpressumPage() {
  return (
    <LegalPage
      titel="Impressum"
      eyebrow="Rechtliches"
      recKey="impressum"
      lead="Anbieterkennzeichnung und verantwortliche Stelle."
    />
  )
}
