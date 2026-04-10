import type { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/seo/siteConfig'

/**
 * Statische Sitemap für öffentliche Seiten.
 *
 * Dynamische Einträge (Events, Stücke) werden in den entsprechenden Schritten
 * ergänzt, sobald der Airtable-Layer steht (Schritt 7) bzw. die Seiten existieren
 * (Schritte 8–9). Dann wird diese Funktion async und lädt aus der DB.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const url = (path: string) =>
    `${siteConfig.url}${path === '/' ? '' : path}`

  return [
    {
      url: url('/'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: url('/tickets'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: url('/stuecke'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: url('/gutscheine'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: url('/team'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: url('/fotos'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: url('/news'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: url('/kontakt'),
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: url('/faq'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: url('/impressum'),
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/datenschutz'),
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/agb'),
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]
}
