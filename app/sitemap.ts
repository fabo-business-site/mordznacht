import type { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/seo/siteConfig'
import { getAlleStuecke, getPublizierteNews, getKommendeEvents, getAktiveRestaurants } from '@/lib/airtable'

/**
 * Sitemap — statische Pfade + dynamische Einträge aus Airtable.
 *
 * - Statische Routen: Startseite, Kernseiten, rechtliche Seiten
 * - Dynamisch: /stuecke/[slug], /news/[slug]
 *
 * Wird von Next.js als /sitemap.xml ausgeliefert. Verwendet denselben
 * Airtable-Layer wie die Seiten selbst.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const url = (path: string) =>
    `${siteConfig.url}${path === '/' ? '' : path}`

  const statisch: MetadataRoute.Sitemap = [
    { url: url('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: url('/tickets'), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: url('/stuecke'), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: url('/gutscheine'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/gutscheine/kaufen'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/team'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/sponsoren'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/fotos'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/news'), lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: url('/shop'), lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/kontakt'), lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: url('/gruppen'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/exklusiv'), lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/bewertungen'), lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    { url: url('/faq'), lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/impressum'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: url('/datenschutz'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: url('/agb'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: url('/stornierung'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ]

  let dynamisch: MetadataRoute.Sitemap = []
  try {
    const [stuecke, news, events, restaurants] = await Promise.all([
      getAlleStuecke(),
      getPublizierteNews(),
      getKommendeEvents(),
      getAktiveRestaurants(),
    ])
    dynamisch = [
      ...stuecke
        .filter((s) => s.slug)
        .map((s) => ({
          url: url(`/stuecke/${s.slug}`),
          lastModified: now,
          changeFrequency: 'monthly' as const,
          priority: 0.7,
        })),
      ...news
        .filter((n) => n.slug)
        .map((n) => ({
          url: url(`/news/${n.slug}`),
          lastModified: n.publiziertAm ?? now,
          changeFrequency: 'monthly' as const,
          priority: 0.5,
        })),
      ...events.map((e) => ({
        url: url(`/tickets/${e.id}`),
        lastModified: now,
        changeFrequency: 'daily' as const,
        priority: 0.7,
      })),
      ...restaurants.map((r) => ({
        url: url(`/restaurants/${r.id}`),
        lastModified: now,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
    ]
  } catch (error) {
    // Airtable darf den Build nicht blockieren — statische Sitemap reicht.
    console.error('[sitemap] dynamische Einträge fehlgeschlagen', error)
  }

  return [...statisch, ...dynamisch]
}
