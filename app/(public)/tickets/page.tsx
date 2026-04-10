import type { Metadata } from 'next'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const metadata: Metadata = {
  title: "Tickets — Mord'Z'Nacht",
  description:
    "Tickets für die Krimidinner-Abende von Mord'Z'Nacht in der Ostschweiz und Liechtenstein. Online-Verkauf startet in Kürze.",
  alternates: { canonical: absoluteUrl('/tickets') },
  openGraph: {
    title: "Tickets — Mord'Z'Nacht",
    url: absoluteUrl('/tickets'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default function TicketsPage() {
  return (
    <ComingSoon
      eyebrow="Tickets"
      titel="Tickets für die kommenden Abende"
      lead="Der Online-Ticketshop startet in Kürze. Bis dahin nimm gerne über unser Kontaktformular mit uns Kontakt auf — wir reservieren dir einen Platz."
      hinweis="Der neue Online-Verkauf mit Platzwahl, Menü-Vorwahl und Gutschein-Einlösung ist in den letzten Zügen. Sobald er live ist, informieren wir per Newsletter."
    />
  )
}
