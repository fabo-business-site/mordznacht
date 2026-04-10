import type { Metadata } from 'next'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Gutscheine — Mord'Z'Nacht",
  description:
    "Verschenke einen unvergesslichen Krimidinner-Abend: Gutscheine von Mord'Z'Nacht — das perfekte Geschenk für Krimi-Fans.",
  alternates: { canonical: absoluteUrl('/gutscheine') },
  openGraph: {
    title: "Gutscheine — Mord'Z'Nacht",
    url: absoluteUrl('/gutscheine'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function GutscheinePage() {
  return (
    <ComingSoon
      eyebrow="Das perfekte Geschenk"
      titel="Gutscheine"
      lead="Verschenke einen spannenden Krimidinner-Abend — flexibel einlösbar für jede Spielstätte und jedes Stück."
      hinweis="Der Online-Verkauf von Gutscheinen startet zusammen mit dem neuen Ticketshop. Für individuelle Beträge oder Express-Wünsche erreichst du uns jederzeit über das Kontaktformular."
    />
  )
}
