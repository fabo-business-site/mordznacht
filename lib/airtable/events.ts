/**
 * Events-Wrapper für die öffentliche Ticket-Anzeige.
 *
 * Schreibende Operationen (Kontingent dekrementieren) liegen in der
 * Checkout-Route — diese Datei ist primär für Reads aus Server Components.
 */

import {
  listAll,
  getById,
  updateOne,
  createOne,
  AirtableError,
} from './client'
import { TABLES } from './tables'

export type EventStatus =
  | 'Aktiv'
  | 'Ausverkauft'
  | 'Gefaehrdet'
  | 'Abgesagt'
  | 'Archiv'

export type Event = {
  id: string
  name: string
  datum: Date | null
  uhrzeit: string | null
  einlass: string | null
  stueckName: string | null
  restaurantName: string | null
  restaurantId: string | null
  preisProPerson: number
  kontingentGesamt: number
  kontingentVerfuegbar: number
  mindestBelegung: number
  status: EventStatus
  schiffEvent: boolean
  stornofristStunden: number | null
  notizen: string | null
}

type EventFields = {
  Name?: string
  Datum?: string
  Uhrzeit?: string
  Einlass?: string
  Stueck_Name?: string
  Restaurant_Name?: string
  /** Linked-Record auf tblw6ip6XyKc0saSQ (Restaurants). Array mit Record-IDs. */
  Restaurant?: string[]
  Preis_pro_Person?: number
  Kontingent_gesamt?: number
  Kontingent_verfuegbar?: number
  MindestBelegung?: number
  Status?: EventStatus
  Schiff_Event?: boolean
  Stornofrist_Stunden?: number
  Notizen?: string
}

function rowToEvent(r: { id: string; fields: EventFields }): Event {
  return {
    id: r.id,
    name: r.fields.Name ?? '',
    datum: r.fields.Datum ? new Date(r.fields.Datum) : null,
    uhrzeit: r.fields.Uhrzeit ?? null,
    einlass: r.fields.Einlass ?? null,
    stueckName: r.fields.Stueck_Name ?? null,
    restaurantName: r.fields.Restaurant_Name ?? null,
    restaurantId: r.fields.Restaurant?.[0] ?? null,
    preisProPerson: r.fields.Preis_pro_Person ?? 0,
    kontingentGesamt: r.fields.Kontingent_gesamt ?? 0,
    kontingentVerfuegbar: r.fields.Kontingent_verfuegbar ?? 0,
    mindestBelegung: r.fields.MindestBelegung ?? 0,
    status: r.fields.Status ?? 'Aktiv',
    schiffEvent: r.fields.Schiff_Event ?? false,
    stornofristStunden: r.fields.Stornofrist_Stunden ?? null,
    notizen: r.fields.Notizen ?? null,
  }
}

/**
 * Alle Events mit Status Aktiv oder Ausverkauft, in der Zukunft, sortiert nach Datum.
 * Vergangene Events werden ausgeblendet.
 */
export async function getKommendeEvents(): Promise<Event[]> {
  const records = await listAll<EventFields>(TABLES.Events, {
    filterByFormula: `AND(OR({Status} = "Aktiv", {Status} = "Ausverkauft", {Status} = "Gefaehrdet"), IS_AFTER({Datum}, DATEADD(TODAY(), -1, 'days')))`,
    sort: [{ field: 'Datum', direction: 'asc' }],
  })
  return records.map(rowToEvent)
}

/**
 * Holt einen einzelnen Event per Airtable Record-ID.
 */
export async function getEventById(id: string): Promise<Event | null> {
  try {
    const record = await getById<EventFields>(TABLES.Events, id)
    return record ? rowToEvent(record) : null
  } catch (error) {
    if (error instanceof AirtableError && error.status === 404) return null
    throw error
  }
}

/**
 * Reduziert das Kontingent atomar (best effort).
 *
 * Achtung: Airtable bietet kein echtes optimistisches Locking.
 * Wir lesen den Wert frisch und schreiben ihn um, das ist ausreichend für
 * unsere Lastprofile (kein Sekundenrun auf einen Slot). Werden zwei
 * Bestellungen gleichzeitig durchgereicht, kann es zu Überbuchung um 1–2
 * Tickets kommen — der Admin sieht das im Dashboard und kann reagieren.
 */
/**
 * Admin-Variante: listet ALLE Events — auch vergangene und archivierte.
 * Sortierung nach Datum absteigend (neueste zuerst).
 */
export async function getAlleEventsFuerAdmin(): Promise<Event[]> {
  const records = await listAll<EventFields>(TABLES.Events, {
    sort: [{ field: 'Datum', direction: 'desc' }],
  })
  return records.map(rowToEvent)
}

/**
 * Eingabe für createEvent/updateEvent aus dem Admin-Formular.
 * Alle Felder sind optional — updateEvent schreibt nur gesetzte Felder,
 * createEvent validiert auf Vollständigkeit in der API-Route.
 */
export type EventInput = {
  name?: string
  datum?: string // ISO YYYY-MM-DD
  uhrzeit?: string | null
  einlass?: string | null
  preisProPerson?: number
  kontingentGesamt?: number
  kontingentVerfuegbar?: number
  mindestBelegung?: number
  status?: EventStatus
  schiffEvent?: boolean
  stornofristStunden?: number | null
  notizen?: string | null
  /** Airtable-Record-ID des verknüpften Restaurants (oder null zum Entfernen). */
  restaurantId?: string | null
}

function inputToFields(input: EventInput): Partial<EventFields> {
  const fields: Partial<EventFields> = {}
  if (input.name !== undefined) fields.Name = input.name
  if (input.datum !== undefined) fields.Datum = input.datum
  if (input.uhrzeit !== undefined) fields.Uhrzeit = input.uhrzeit ?? undefined
  if (input.einlass !== undefined) fields.Einlass = input.einlass ?? undefined
  if (input.preisProPerson !== undefined)
    fields.Preis_pro_Person = input.preisProPerson
  if (input.kontingentGesamt !== undefined)
    fields.Kontingent_gesamt = input.kontingentGesamt
  if (input.kontingentVerfuegbar !== undefined)
    fields.Kontingent_verfuegbar = input.kontingentVerfuegbar
  if (input.mindestBelegung !== undefined)
    fields.MindestBelegung = input.mindestBelegung
  if (input.status !== undefined) fields.Status = input.status
  if (input.schiffEvent !== undefined) fields.Schiff_Event = input.schiffEvent
  if (input.stornofristStunden !== undefined)
    fields.Stornofrist_Stunden = input.stornofristStunden ?? undefined
  if (input.notizen !== undefined) fields.Notizen = input.notizen ?? undefined
  if (input.restaurantId !== undefined) {
    fields.Restaurant = input.restaurantId ? [input.restaurantId] : []
  }
  return fields
}

/**
 * Legt einen neuen Event an. Die API-Route prüft Pflichtfelder vorher per Zod.
 */
export async function createEvent(input: EventInput): Promise<Event> {
  const record = await createOne<EventFields>(
    TABLES.Events,
    inputToFields(input),
  )
  return rowToEvent(record)
}

/**
 * Aktualisiert einzelne Felder eines Events (PATCH).
 */
export async function updateEvent(
  id: string,
  input: EventInput,
): Promise<Event> {
  const record = await updateOne<EventFields>(
    TABLES.Events,
    id,
    inputToFields(input),
  )
  return rowToEvent(record)
}

/**
 * Weiches Löschen: setzt Status auf Archiv. Ein Hart-Delete ist nicht
 * vorgesehen, weil bereits verknüpfte Buchungen sonst ins Leere zeigen.
 */
export async function archiveEvent(id: string): Promise<Event> {
  return updateEvent(id, { status: 'Archiv' })
}

export async function decrementKontingent(
  eventId: string,
  anzahl: number,
): Promise<{ ok: boolean; verbleibend: number }> {
  const event = await getEventById(eventId)
  if (!event) return { ok: false, verbleibend: 0 }
  const neu = Math.max(0, event.kontingentVerfuegbar - anzahl)
  if (event.kontingentVerfuegbar < anzahl) {
    return { ok: false, verbleibend: event.kontingentVerfuegbar }
  }
  await updateOne<EventFields>(TABLES.Events, eventId, {
    Kontingent_verfuegbar: neu,
    Status: neu === 0 ? 'Ausverkauft' : 'Aktiv',
  })
  return { ok: true, verbleibend: neu }
}

/**
 * Setzt den Event auf "Abgesagt". Reine Status-Operation — die Stornierung
 * der zugehörigen Buchungen passiert in der API-Route, damit Mailversand
 * und Airtable-Updates dort gebündelt geloggt werden.
 */
export async function setEventAbgesagt(id: string): Promise<Event> {
  return updateEvent(id, { status: 'Abgesagt' })
}
