import { JsonLd } from './JsonLd'

/**
 * FAQPage Schema fuer die FAQ-Seite.
 * Google zeigt FAQ-Rich-Results direkt in den Suchergebnissen an.
 *
 * @see https://developers.google.com/search/docs/appearance/structured-data/faqpage
 */
type FaqItem = {
  frage: string
  antwort: string
}

export function FAQPageJsonLd({ items }: { items: FaqItem[] }) {
  if (items.length === 0) return null

  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.frage,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.antwort,
      },
    })),
  }

  return <JsonLd id="faq-jsonld" data={data} />
}
