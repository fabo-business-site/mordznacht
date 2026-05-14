import type { Metadata } from 'next'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Shop — Mord'Z'Nacht",
  description:
    "Der Mord'Z'Nacht Shop öffnet bald: Fanartikel, Bücher und Überraschungen rund um unser Krimidinner-Ensemble.",
  alternates: { canonical: absoluteUrl('/shop') },
  openGraph: {
    title: "Shop — Mord'Z'Nacht",
    description:
      "Der Mord'Z'Nacht Shop öffnet bald: Fanartikel, Bücher und Überraschungen rund um unser Krimidinner-Ensemble.",
    url: absoluteUrl('/shop'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function ShopPage() {
  return (
    <ComingSoon
      eyebrow="Bald erhältlich"
      titel="Unser Shop"
      lead="Fanartikel, Krimi-Bücher aus eigener Feder und Überraschungen rund um Mord'Z'Nacht — der Shop öffnet bald."
      hinweis="Wir bereiten den Shop aktuell vor. Sobald die ersten Artikel verfügbar sind, findest du sie hier."
    />
  )
}
