import type { Metadata } from 'next'
import { OrganizationJsonLd } from '@/components/seo/OrganizationJsonLd'
import { HeroSection } from '@/components/home/HeroSection'
import { IntroSection } from '@/components/home/IntroSection'
import { StueckePreview } from '@/components/home/StueckePreview'
import { EventsPreview } from '@/components/home/EventsPreview'
import { RestaurantsStrip } from '@/components/home/RestaurantsStrip'
import { SponsorenStrip } from '@/components/home/SponsorenStrip'

export const metadata: Metadata = {
  title: 'Krimidinner-Theater in Ostschweiz & Liechtenstein',
  description:
    "Mord'Z'Nacht: Schweizerdeutsches Krimidinner-Theater in der Ostschweiz, Liechtenstein und im Rheintal. Mysteriöse Abende mit Dinner, Live-Theater und Mord. Tickets online.",
  alternates: { canonical: '/' },
  openGraph: {
    title: "Mord'Z'Nacht — Krimidinner in Ostschweiz & Liechtenstein",
    description:
      'Schweizerdeutsches Krimidinner-Theater. Live-Inszenierung, Dinner und Mord. Termine in der Ostschweiz, Liechtenstein und im Rheintal.',
    url: '/',
  },
}

export default function HomePage() {
  // Events: sobald Airtable-Layer fertig ist (Schritt 7), hier
  //   const events = await getNextEvents(6)
  // Bis dahin: leeres Array → EventsPreview zeigt Platzhalter.
  const events: never[] = []

  return (
    <>
      <OrganizationJsonLd />
      <HeroSection />
      <IntroSection />
      <EventsPreview events={events} />
      <StueckePreview />
      <RestaurantsStrip />
      <SponsorenStrip />
    </>
  )
}
