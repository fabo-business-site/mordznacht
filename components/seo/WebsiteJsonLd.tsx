import { siteConfig, absoluteUrl } from '@/lib/seo/siteConfig'
import { JsonLd } from './JsonLd'

/**
 * Website Schema mit potentieller SearchAction — hilft Google die Site-Wide
 * Suche (hier: FAQ/News) als Sitelinks-Search-Box anzubieten.
 *
 * Einbau einmalig im Root-Layout oder auf der Startseite.
 */
export function WebsiteJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: siteConfig.lang,
    description: siteConfig.description,
    publisher: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
      logo: absoluteUrl('/logo.png'),
    },
  }
  return <JsonLd id="website-jsonld" data={data} />
}
