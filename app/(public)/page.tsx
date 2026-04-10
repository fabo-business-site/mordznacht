import type { Metadata } from 'next'
import { OrganizationJsonLd } from '@/components/seo/OrganizationJsonLd'
import { HeroSection } from '@/components/home/HeroSection'
import { IntroSection } from '@/components/home/IntroSection'
import { StueckePreview } from '@/components/home/StueckePreview'
import { EventsPreview } from '@/components/home/EventsPreview'
import { RestaurantsStrip } from '@/components/home/RestaurantsStrip'
import { SponsorenStrip } from '@/components/home/SponsorenStrip'
import {
  getAktiveRestaurants,
  getAktiveSponsoren,
  getAlleStuecke,
  getSeiteninhalt,
} from '@/lib/airtable/content'

// ISR: alle 5 Minuten neu rendern
export const revalidate = 300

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

// Fallback-Werte, falls ein Key in Airtable fehlt — damit die Seite
// niemals mit leeren Texten ausgeliefert wird.
const FALLBACK = {
  heroEyebrow: 'Krimidinner-Theater',
  heroTitel: "Mord'Z'Nacht",
  heroUntertitel:
    'Ein Abend voller Spannung, Genuss und Mysterium. Live-Theater und Drei-Gang-Dinner in ausgewählten Restaurants der Ostschweiz, in Liechtenstein und im Rheintal.',
  heroPrimaryText: 'Tickets sichern',
  heroPrimaryLink: '/tickets',
  heroSecondaryText: 'Stücke entdecken',
  heroSecondaryLink: '/stuecke',
  introEyebrow: 'Der Abend',
  introTitel: 'Dinner. Drama. Ein Mordfall.',
  introText:
    'Zwischen den Gängen entspinnt sich ein Theaterstück, an dessen Ende ein Mord aufgeklärt werden will. Unsere Ensemble-Mitglieder spielen direkt an Ihrem Tisch — Sie sind nicht nur Zuschauer, sondern Teil des Abends.',
  einlass: '18:30 Uhr',
  einlassNote: 'Empfang mit Apéro',
  beginn: '19:00 Uhr',
  beginnNote: 'Das Stück hebt an',
  dauer: 'ca. 4 Stunden',
  dauerNote: 'Drei Gänge, drei Akte',
}

export default async function HomePage() {
  // Parallel alle Queries, jede mit ihrem eigenen Fehler-Fallback
  const [stuecke, restaurants, sponsoren, content] = await Promise.all([
    getAlleStuecke().catch((e) => {
      console.error('[home] getAlleStuecke:', e)
      return []
    }),
    getAktiveRestaurants().catch((e) => {
      console.error('[home] getAktiveRestaurants:', e)
      return []
    }),
    getAktiveSponsoren().catch((e) => {
      console.error('[home] getAktiveSponsoren:', e)
      return []
    }),
    getSeiteninhalt().catch((e) => {
      console.error('[home] getSeiteninhalt:', e)
      return {} as Record<string, string>
    }),
  ])

  const get = (key: string, fallback: string) => content[key] ?? fallback

  // Events kommen in Schritt 9 aus Airtable
  const events: never[] = []

  return (
    <>
      <OrganizationJsonLd />
      <HeroSection
        eyebrow={get('startseite_hero_eyebrow', FALLBACK.heroEyebrow)}
        titel={get('startseite_hero_titel', FALLBACK.heroTitel)}
        untertitel={get('startseite_hero_untertitel', FALLBACK.heroUntertitel)}
        primaryText={get('startseite_hero_button_primary_text', FALLBACK.heroPrimaryText)}
        primaryHref={get('startseite_hero_button_primary_link', FALLBACK.heroPrimaryLink)}
        secondaryText={get('startseite_hero_button_secondary_text', FALLBACK.heroSecondaryText)}
        secondaryHref={get('startseite_hero_button_secondary_link', FALLBACK.heroSecondaryLink)}
      />
      <IntroSection
        eyebrow={get('startseite_intro_eyebrow', FALLBACK.introEyebrow)}
        titel={get('startseite_intro_titel', FALLBACK.introTitel)}
        text={get('startseite_intro_text', FALLBACK.introText)}
        einlass={get('startseite_einlass', FALLBACK.einlass)}
        einlassNote={get('startseite_einlass_note', FALLBACK.einlassNote)}
        beginn={get('startseite_beginn', FALLBACK.beginn)}
        beginnNote={get('startseite_beginn_note', FALLBACK.beginnNote)}
        dauer={get('startseite_dauer', FALLBACK.dauer)}
        dauerNote={get('startseite_dauer_note', FALLBACK.dauerNote)}
      />
      <EventsPreview events={events} />
      <StueckePreview stuecke={stuecke} />
      <RestaurantsStrip restaurants={restaurants} />
      <SponsorenStrip sponsoren={sponsoren} />
    </>
  )
}
