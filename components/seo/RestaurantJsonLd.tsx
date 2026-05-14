import { JsonLd } from './JsonLd'
import { absoluteUrl } from '@/lib/seo/siteConfig'
import type { Restaurant } from '@/lib/airtable/restaurants'

/**
 * FoodEstablishment / Restaurant Schema fuer Restaurant-Detailseiten.
 * Liefert Google strukturierte Daten zu Spielstaetten.
 *
 * @see https://developers.google.com/search/docs/appearance/structured-data/local-business
 */
export function RestaurantJsonLd({ restaurant }: { restaurant: Restaurant }) {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'FoodEstablishment',
    name: restaurant.name,
    url: restaurant.website ?? absoluteUrl(`/restaurants/${restaurant.id}`),
  }

  if (restaurant.adresse || restaurant.ort || restaurant.plz) {
    const address: Record<string, unknown> = {
      '@type': 'PostalAddress',
      addressCountry: 'CH',
    }
    if (restaurant.adresse) address.streetAddress = restaurant.adresse
    if (restaurant.plz) address.postalCode = restaurant.plz
    if (restaurant.ort) address.addressLocality = restaurant.ort
    data.address = address
  }

  if (restaurant.telefon) data.telephone = restaurant.telefon
  if (restaurant.beschreibung) data.description = restaurant.beschreibung

  // Bild: Logo + Galerie-Fotos
  const images: string[] = []
  if (restaurant.logoUrl) images.push(restaurant.logoUrl)
  images.push(...restaurant.fotos)
  if (images.length > 0) {
    data.image = images.length === 1 ? images[0] : images
  }

  return <JsonLd id="restaurant-jsonld" data={data} />
}
