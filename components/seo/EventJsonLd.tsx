import { JsonLd } from './JsonLd'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'
import type { Event } from '@/lib/airtable/events'
import type { Restaurant } from '@/lib/airtable/restaurants'

/**
 * Schema.org Event / TheaterEvent JSON-LD fuer Event-Detailseiten.
 *
 * Erzeugt Google-kompatibles strukturiertes Markup inkl.
 * location (mit Adresse), offers, organizer, eventStatus und
 * eventAttendanceMode.
 *
 * @see https://developers.google.com/search/docs/appearance/structured-data/event
 */
type EventJsonLdProps = {
  event: Event
  /** Verlinktes Restaurant mit Adressdaten (optional). */
  restaurant?: Restaurant | null
  /** Optionale Bild-URL fuer das Event (z.B. Stueck-Bild). */
  imageUrl?: string | null
}

export function EventJsonLd({ event, restaurant, imageUrl }: EventJsonLdProps) {
  const ausverkauft =
    event.status === 'Ausverkauft' || event.kontingentVerfuegbar <= 0

  // startDate als ISO-8601 mit Uhrzeit (falls vorhanden)
  let startDate: string | undefined
  if (event.datum) {
    if (event.uhrzeit) {
      // Uhrzeit ist z.B. "19:00" — wir nehmen Europe/Zurich als Offset
      startDate = formatDateWithTime(event.datum, event.uhrzeit)
    } else {
      startDate = event.datum.toISOString().split('T')[0]
    }
  }

  // endDate schaetzen: Krimidinner dauert typisch ~3–4h
  let endDate: string | undefined
  if (event.datum && event.uhrzeit) {
    endDate = formatDateWithTime(event.datum, event.uhrzeit, 4)
  }

  // eventStatus
  let eventStatus: string
  switch (event.status) {
    case 'Abgesagt':
      eventStatus = 'https://schema.org/EventCancelled'
      break
    case 'Archiv':
      eventStatus = 'https://schema.org/EventCancelled'
      break
    default:
      eventStatus = 'https://schema.org/EventScheduled'
  }

  // Location: mit vollstaendiger Adresse wenn Restaurant vorhanden
  const location: Record<string, unknown> = {
    '@type': 'Place',
    name: restaurant?.name ?? event.restaurantName ?? siteConfig.name,
  }
  if (restaurant) {
    const address: Record<string, unknown> = {
      '@type': 'PostalAddress',
      addressCountry: 'CH',
    }
    if (restaurant.adresse) address.streetAddress = restaurant.adresse
    if (restaurant.plz) address.postalCode = restaurant.plz
    if (restaurant.ort) address.addressLocality = restaurant.ort
    location.address = address
    if (restaurant.website) location.url = restaurant.website
  }

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'TheaterEvent',
    name: event.stueckName ?? event.name,
    startDate,
    endDate,
    eventStatus,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location,
    offers: {
      '@type': 'Offer',
      price: event.preisProPerson,
      priceCurrency: 'CHF',
      availability: ausverkauft
        ? 'https://schema.org/SoldOut'
        : 'https://schema.org/InStock',
      url: absoluteUrl(`/tickets/${event.id}/checkout`),
      validFrom: new Date().toISOString().split('T')[0],
    },
    organizer: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
    },
    performer: {
      '@type': 'PerformingGroup',
      name: siteConfig.name,
    },
    description: buildDescription(event),
    url: absoluteUrl(`/tickets/${event.id}`),
  }

  if (imageUrl) {
    data.image = imageUrl
  }

  return <JsonLd id="event-jsonld" data={data} />
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

/**
 * Kombiniert ein Date-Objekt mit einem Uhrzeit-String (z.B. "19:00")
 * zu einem ISO-8601 String mit +01:00 / +02:00 (CET/CEST).
 *
 * Vereinfachung: Wir verwenden +01:00 fuer Winter (Nov-Mrz) und +02:00
 * fuer Sommer (Apr-Okt). Fuer Event-SEO voellig ausreichend.
 */
function formatDateWithTime(
  date: Date,
  time: string,
  addHours = 0,
): string {
  const [h, m] = time.split(':').map(Number)
  const d = new Date(date)
  d.setHours((h ?? 0) + addHours, m ?? 0, 0, 0)
  const month = d.getMonth() + 1 // 1-based
  const offset = month >= 4 && month <= 10 ? '+02:00' : '+01:00'
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:00${offset}`
  )
}

function buildDescription(event: Event): string {
  const parts: string[] = []
  if (event.stueckName) {
    parts.push(`Krimidinner "${event.stueckName}"`)
  } else {
    parts.push('Krimidinner')
  }
  if (event.restaurantName) {
    parts.push(`im ${event.restaurantName}`)
  }
  parts.push(`- ein Abend voller Spannung, Genuss und Mysterium von Mord'Z'Nacht.`)
  if (event.preisProPerson > 0) {
    parts.push(`Preis: CHF ${event.preisProPerson} pro Person.`)
  }
  return parts.join(' ')
}
