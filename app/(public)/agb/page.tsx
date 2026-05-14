import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/LegalPage'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "AGB — Mord'Z'Nacht",
  description: "Allgemeine Geschäftsbedingungen von Mord'Z'Nacht für Tickets, Gutscheine und Veranstaltungen.",
  alternates: { canonical: absoluteUrl('/agb') },
  robots: { index: true, follow: true },
  openGraph: {
    title: "AGB — Mord'Z'Nacht",
    description: "Allgemeine Geschäftsbedingungen von Mord'Z'Nacht für Tickets, Gutscheine und Veranstaltungen.",
    url: absoluteUrl('/agb'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function AgbPage() {
  return (
    <LegalPage
      titel="Allgemeine Geschäftsbedingungen"
      eyebrow="Rechtliches"
      recKey="agb"
      lead="Diese AGB gelten für alle Buchungen und Ticketkäufe über mordznacht.com."
    />
  )
}
