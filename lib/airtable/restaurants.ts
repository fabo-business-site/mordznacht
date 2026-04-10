/**
 * Restaurants-Wrapper — CRUD + erweiterte Felder (Fotos, Beschreibung, Telefon).
 *
 * Die Basis-Typen sind kompatibel zu lib/airtable/content.ts (Restaurant-Typ),
 * werden hier aber um Felder erweitert die in der erweiterten Verwaltung benötigt
 * werden: Beschreibung, Telefon, Galerie-Fotos, reverse-Link auf Events.
 */

import {
  listAll,
  getById,
  createOne,
  updateOne,
  deleteOne,
  AirtableError,
} from './client'
import { TABLES } from './tables'

export type Restaurant = {
  id: string
  name: string
  logoUrl: string | null
  adresse: string | null
  plz: string | null
  ort: string | null
  website: string | null
  telefon: string | null
  beschreibung: string | null
  fotos: string[]
  aktiv: boolean
  /** Verknüpfte Event-Record-IDs (reverse-Link aus Airtable) */
  eventIds: string[]
}

type RestaurantFields = {
  Name?: string
  LogoURL?: string
  Adresse?: string
  PLZ?: string
  Ort?: string
  Website?: string
  Telefon?: string
  Beschreibung?: string
  /** Newline-getrennte URLs (multilineText) */
  Fotos_URLs?: string
  Aktiv?: boolean
  Events?: string[]
}

function parseFotos(raw: string | undefined): string[] {
  if (!raw) return []
  return raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

function rowToRestaurant(r: {
  id: string
  fields: RestaurantFields
}): Restaurant {
  return {
    id: r.id,
    name: r.fields.Name ?? '',
    logoUrl: r.fields.LogoURL ?? null,
    adresse: r.fields.Adresse ?? null,
    plz: r.fields.PLZ ?? null,
    ort: r.fields.Ort ?? null,
    website: r.fields.Website ?? null,
    telefon: r.fields.Telefon ?? null,
    beschreibung: r.fields.Beschreibung ?? null,
    fotos: parseFotos(r.fields.Fotos_URLs),
    aktiv: r.fields.Aktiv ?? false,
    eventIds: r.fields.Events ?? [],
  }
}

export type RestaurantInput = {
  name?: string
  logoUrl?: string | null
  adresse?: string | null
  plz?: string | null
  ort?: string | null
  website?: string | null
  telefon?: string | null
  beschreibung?: string | null
  fotos?: string[]
  aktiv?: boolean
}

function inputToFields(input: RestaurantInput): Partial<RestaurantFields> {
  const f: Partial<RestaurantFields> = {}
  if (input.name !== undefined) f.Name = input.name
  if (input.logoUrl !== undefined) f.LogoURL = input.logoUrl ?? undefined
  if (input.adresse !== undefined) f.Adresse = input.adresse ?? undefined
  if (input.plz !== undefined) f.PLZ = input.plz ?? undefined
  if (input.ort !== undefined) f.Ort = input.ort ?? undefined
  if (input.website !== undefined) f.Website = input.website ?? undefined
  if (input.telefon !== undefined) f.Telefon = input.telefon ?? undefined
  if (input.beschreibung !== undefined)
    f.Beschreibung = input.beschreibung ?? undefined
  if (input.fotos !== undefined) f.Fotos_URLs = input.fotos.join('\n')
  if (input.aktiv !== undefined) f.Aktiv = input.aktiv
  return f
}

/**
 * Hilfs-Lookup: Map von Restaurant-ID auf Restaurant-Record.
 * Wird von Event-Views verwendet, um den Restaurant-Namen aus dem verlinkten
 * Record zu holen (weil wir den singleLineText `Restaurant_Name` in Events
 * nicht mehr pflegen).
 */
export async function getRestaurantsMap(): Promise<Map<string, Restaurant>> {
  const all = await listAll<RestaurantFields>(TABLES.Restaurants, {})
  const map = new Map<string, Restaurant>()
  for (const r of all) {
    map.set(r.id, rowToRestaurant(r))
  }
  return map
}

/**
 * Admin-View: alle Restaurants, auch inaktive.
 */
export async function getAlleRestaurantsAdmin(): Promise<Restaurant[]> {
  const records = await listAll<RestaurantFields>(TABLES.Restaurants, {
    sort: [{ field: 'Name', direction: 'asc' }],
  })
  return records.map(rowToRestaurant)
}

export async function getRestaurantById(
  id: string,
): Promise<Restaurant | null> {
  try {
    const rec = await getById<RestaurantFields>(TABLES.Restaurants, id)
    return rec ? rowToRestaurant(rec) : null
  } catch (err) {
    if (err instanceof AirtableError && err.status === 404) return null
    throw err
  }
}

export async function createRestaurant(
  input: RestaurantInput,
): Promise<Restaurant> {
  const rec = await createOne<RestaurantFields>(
    TABLES.Restaurants,
    inputToFields(input),
  )
  return rowToRestaurant(rec)
}

export async function updateRestaurant(
  id: string,
  input: RestaurantInput,
): Promise<Restaurant> {
  const rec = await updateOne<RestaurantFields>(
    TABLES.Restaurants,
    id,
    inputToFields(input),
  )
  return rowToRestaurant(rec)
}

export async function deleteRestaurant(id: string): Promise<void> {
  await deleteOne(TABLES.Restaurants, id)
}

/**
 * Alle Restaurants, die mindestens ein aktives/ausverkauftes Event in der
 * Zukunft haben. Grundlage für den Homepage-Strip + die öffentliche
 * Restaurant-Liste.
 *
 * Implementierung: holt einmal die Restaurants + einmal die kommenden Events
 * und verknüpft in JS. Das ist simpler und robuster als verschachtelte
 * Airtable-Formeln (die mit Lookups schwierig zu schreiben sind).
 */
export async function getRestaurantsMitAktivenEvents(): Promise<Restaurant[]> {
  const { getKommendeEvents } = await import('./events')
  const [alle, events] = await Promise.all([
    listAll<RestaurantFields>(TABLES.Restaurants, {
      filterByFormula: `{Aktiv} = TRUE()`,
      sort: [{ field: 'Name', direction: 'asc' }],
    }),
    getKommendeEvents(),
  ])
  const aktiveRestaurantIds = new Set<string>()
  for (const ev of events) {
    if (ev.restaurantId) aktiveRestaurantIds.add(ev.restaurantId)
  }
  return alle
    .map(rowToRestaurant)
    .filter((r) => aktiveRestaurantIds.has(r.id))
}
