import { siteConfig, absoluteUrl } from '@/lib/seo/siteConfig'
import { JsonLd } from './JsonLd'

/**
 * Organization Schema für die Startseite (und andere globale Stellen).
 * Liefert Google die Basisinformationen über Mord'Z'Nacht.
 */
export function OrganizationJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl('/logo.png'),
    description: siteConfig.description,
    address: {
      '@type': 'PostalAddress',
      addressRegion: siteConfig.address.region,
      addressCountry: siteConfig.address.country,
    },
    areaServed: siteConfig.regions.map((region) => ({
      '@type': 'AdministrativeArea',
      name: region,
    })),
    sameAs: [siteConfig.social.instagram, siteConfig.social.facebook],
  }

  return <JsonLd id="organization-jsonld" data={data} />
}
