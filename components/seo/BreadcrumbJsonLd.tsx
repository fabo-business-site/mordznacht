import { absoluteUrl } from '@/lib/seo/siteConfig'
import { JsonLd } from './JsonLd'

/**
 * BreadcrumbList-Schema für Detail-Seiten (Stücke, News, Event-Tickets).
 * Google zeigt damit die Hierarchie in den Such-Ergebnissen an.
 *
 * Verwendung:
 *   <BreadcrumbJsonLd items={[
 *     { name: 'Start', path: '/' },
 *     { name: 'Stücke', path: '/stuecke' },
 *     { name: 'Alphütte des Wahnsinns', path: '/stuecke/alphuette' },
 *   ]} />
 */
type Crumb = { name: string; path: string }

export function BreadcrumbJsonLd({ items }: { items: Crumb[] }) {
  if (items.length === 0) return null
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
  return <JsonLd data={data} />
}
