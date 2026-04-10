/**
 * Zentrale Site-Konfiguration für SEO, Metadata und strukturierte Daten.
 * Wird von Layout, sitemap.ts, robots.ts, manifest.ts und JSON-LD-Komponenten
 * verwendet. Änderungen hier wirken sich auf die gesamte Seite aus.
 */

export const siteConfig = {
  name: "Mord'Z'Nacht",
  shortName: "Mord'Z'Nacht",
  url: 'https://mordznacht.com',
  locale: 'de_CH',
  lang: 'de-CH',
  description:
    'Schweizerdeutsches Krimidinner-Theater in der Ostschweiz und Liechtenstein. Ein Abend voller Spannung, Genuss und Mysterium.',
  // Primäre Keywords (GEO + Thema) für die Startseite
  keywords: [
    'Krimidinner',
    'Krimidinner Ostschweiz',
    'Krimidinner Liechtenstein',
    'Krimidinner St. Gallen',
    'Dinner Krimi Theater Schweiz',
    'Abendprogramm Ostschweiz',
    'Theater Liechtenstein',
    'Event Rheintal',
    'Krimi Abend',
    'Dinner Theater',
  ],
  regions: ['Ostschweiz', 'Liechtenstein', 'Vorarlberg', 'Rheintal'],
  address: {
    region: 'Ostschweiz',
    country: 'CH',
  },
  social: {
    instagram: 'https://www.instagram.com/mordznacht/',
    facebook: 'https://www.facebook.com/people/MordZNacht/100064059764459/',
  },
  themeColor: '#0a0a0a',
  backgroundColor: '#0a0a0a',
  ogImage: '/og-default.png',
} as const

export type SiteConfig = typeof siteConfig

/**
 * Hilfsfunktion: Erstellt absolute URL aus relativem Pfad.
 */
export function absoluteUrl(path: string = ''): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${siteConfig.url}${cleanPath === '/' ? '' : cleanPath}`
}
