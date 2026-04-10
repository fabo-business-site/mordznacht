/**
 * Statische Inhalte aus dem Projektbrief Abschnitt 11.
 *
 * WICHTIG: Diese Datei ist ein TEMPORÄRER Stopgap, bis der Airtable-Layer
 * (Schritt 7) fertig ist. Die Typen spiegeln die späteren Airtable-Tabellen
 * wider, damit die UI-Komponenten unverändert bleiben, wenn wir die
 * Datenquelle wechseln.
 *
 * Keine erfundenen Inhalte — ausschliesslich was der Brief explizit nennt.
 */

export type Stueck = {
  id: string
  titel: string
  slug: string
  beschreibung?: string
  bildUrl?: string
  status: 'aktiv' | 'archiv'
}

export type Restaurant = {
  id: string
  name: string
  logoUrl?: string
  adresse?: string
  plz?: string
  ort?: string
  website?: string
  aktiv: boolean
}

export type Sponsor = {
  id: string
  name: string
  logoUrl?: string
  website?: string
  aktiv: boolean
}

/**
 * Die sechs aktuellen Stücke (Brief Abschnitt 11).
 * Reihenfolge wie im Brief.
 */
export const STUECKE: Stueck[] = [
  {
    id: 'stk-1',
    titel: 'Alphütte des Wahnsinns – Krank wie deine Geheimnisse',
    slug: 'alphuette-des-wahnsinns',
    status: 'aktiv',
  },
  {
    id: 'stk-2',
    titel:
      'Von blindem Adel und scharfen Zungen – Ein Zug ins Verderben',
    slug: 'von-blindem-adel-und-scharfen-zungen',
    status: 'aktiv',
  },
  {
    id: 'stk-3',
    titel: 'Wer zu viel Nascht, den bestraft…',
    slug: 'wer-zu-viel-nascht',
    status: 'aktiv',
  },
  {
    id: 'stk-4',
    titel: 'Mord auf dem Kreuzfahrtschiff',
    slug: 'mord-auf-dem-kreuzfahrtschiff',
    status: 'aktiv',
  },
  {
    id: 'stk-5',
    titel: 'Die Saga der roten Hexen und schwarzen Magiern',
    slug: 'die-saga-der-roten-hexen-und-schwarzen-magiern',
    status: 'aktiv',
  },
  {
    id: 'stk-6',
    titel: 'In der Drogerie Seifenblase',
    slug: 'in-der-drogerie-seifenblase',
    status: 'aktiv',
  },
]

/**
 * Partner-Restaurants (Brief Abschnitt 11).
 * Adressen/PLZ/Orte liegen im Brief nicht vor und werden später aus Airtable
 * nachgeliefert — deshalb hier bewusst leer.
 */
export const RESTAURANTS: Restaurant[] = [
  { id: 'rst-1', name: 'Berwerk', aktiv: true },
  { id: 'rst-2', name: 'Berggasthaus Staubern', aktiv: true },
  { id: 'rst-3', name: 'Rössle', aktiv: true },
  { id: 'rst-4', name: 'Steiniger Tisch', aktiv: true },
  { id: 'rst-5', name: 'Landgasthof', aktiv: true },
]

/**
 * Sponsoren (Brief Abschnitt 11).
 */
export const SPONSOREN: Sponsor[] = [
  { id: 'spn-1', name: 'Alpin Royal', aktiv: true },
]

/**
 * Fixe Zeiten aus Brief Abschnitt 11.
 */
export const SHOW_TIMES = {
  einlass: '18:30 Uhr',
  beginn: '19:00 Uhr',
  dauer: 'ca. 4 Stunden',
} as const
