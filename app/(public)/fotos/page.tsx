import type { Metadata } from 'next'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Fotos & Impressionen — Mord'Z'Nacht",
  description:
    "Impressionen aus unseren Krimidinner-Abenden: Szenen, Ensemble und Stimmungen von Mord'Z'Nacht.",
  alternates: { canonical: absoluteUrl('/fotos') },
  openGraph: {
    title: "Fotos — Mord'Z'Nacht",
    description:
      "Impressionen aus unseren Krimidinner-Abenden: Szenen, Ensemble und Stimmungen von Mord'Z'Nacht.",
    url: absoluteUrl('/fotos'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function FotosPage() {
  return (
    <ComingSoon
      eyebrow="Impressionen"
      titel="Fotogalerie"
      lead="Einblicke in unsere Krimidinner-Abende — Szenen, Ensemble und Stimmungen aus der Ostschweiz und Liechtenstein."
      hinweis="Die neue Fotogalerie wird gerade aufgebaut. Bis dahin findest du Bilder auf unserem Instagram- und Facebook-Profil."
    />
  )
}
