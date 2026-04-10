/**
 * Events-Wrapper für die öffentliche Ticket-Anzeige.
 *
 * Schreibende Operationen (Kontingent dekrementieren) liegen in der
 * Checkout-Route — diese Datei ist primär für Reads aus Server Components.
 */

import { listAll, getById, updateOne, AirtableError } from './client'
import { TABLES } from './tables'

export type EventStatus = 'Aktiv' | 'Ausverkauft' | 'Abgesagt' | 'Archiv'

export type Event = {
  id: string
  name: string
  datum: Date | null
  uhrzeit: string | null
  einlass: string | null
  stueckName: string | null
  restaurantName: string | null
  preisProPerson: number
  kontingentGesamt: number
  kontingentVerfuegbar: number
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
  Preis_pro_Person?: number
  Kontingent_gesamt?: number
  Kontingent_verfuegbar?: number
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
    preisProPerson: r.fields.Preis_pro_Person ?? 0,
    kontingentGesamt: r.fields.Kontingent_gesamt ?? 0,
    kontingentVerfuegbar: r.fields.Kontingent_verfuegbar ?? 0,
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
    filterByFormula: `AND(OR({Status} = "Aktiv", {Status} = "Ausverkauft"), IS_AFTER({Datum}, DATEADD(TODAY(), -1, 'days')))`,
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
