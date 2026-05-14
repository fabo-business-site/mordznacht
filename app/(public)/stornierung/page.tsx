import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/LegalPage'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Stornierung & Umbuchung — Mord'Z'Nacht",
  description: "Stornierungs- und Umbuchungsbedingungen für Tickets von Mord'Z'Nacht.",
  alternates: { canonical: absoluteUrl('/stornierung') },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Stornierung & Umbuchung — Mord'Z'Nacht",
    description: "Stornierungs- und Umbuchungsbedingungen für Tickets von Mord'Z'Nacht.",
    url: absoluteUrl('/stornierung'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function StornierungPage() {
  return (
    <LegalPage
      titel="Stornierung & Umbuchung"
      eyebrow="Rechtliches"
      recKey="stornierung"
      lead="Alles Wichtige zur Stornierung und Umbuchung deines Tickets — Fristen, Gebühren und Rückerstattung."
    />
  )
}
