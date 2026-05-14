/**
 * Warteliste — FIFO-Queue für ausverkaufte Events.
 *
 * Aus ZUSATZ_KAPAZITAET_WARTELISTE.md.
 * Wird von Ticketshop-Wartelisten-Formular, n8n-Webhook (Warteliste-Check)
 * und Admin-Übersicht /admin/events/[id]/warteliste verwendet.
 */

import { createOne, listAll, updateOne } from './client'
import { TABLES } from './tables'
import { escapeAirtableValue } from './utils'

type WartelisteFields = {
  Event?: string[]
  Vorname?: string
  Nachname?: string
  Email?: string
  Telefon?: string
  AnzahlTickets?: number
  MenuOptionenJSON?: string
  EingetretenAm?: string
  BenachrichtigtAm?: string
  Status?: 'wartend' | 'benachrichtigt' | 'gebucht' | 'abgelaufen'
}

export type WartelistenEintrag = {
  id: string
  eventId: string | null
  vorname: string
  nachname: string
  email: string
  telefon: string | null
  anzahlTickets: number
  menuOptionen: unknown
  eingetretenAm: Date | null
  benachrichtigtAm: Date | null
  status: 'wartend' | 'benachrichtigt' | 'gebucht' | 'abgelaufen'
}

function toEintrag(r: { id: string; fields: WartelisteFields }): WartelistenEintrag {
  let menu: unknown = null
  if (r.fields.MenuOptionenJSON) {
    try {
      menu = JSON.parse(r.fields.MenuOptionenJSON)
    } catch {
      menu = r.fields.MenuOptionenJSON
    }
  }
  return {
    id: r.id,
    eventId: r.fields.Event?.[0] ?? null,
    vorname: r.fields.Vorname ?? '',
    nachname: r.fields.Nachname ?? '',
    email: r.fields.Email ?? '',
    telefon: r.fields.Telefon ?? null,
    anzahlTickets: r.fields.AnzahlTickets ?? 0,
    menuOptionen: menu,
    eingetretenAm: r.fields.EingetretenAm ? new Date(r.fields.EingetretenAm) : null,
    benachrichtigtAm: r.fields.BenachrichtigtAm ? new Date(r.fields.BenachrichtigtAm) : null,
    status: r.fields.Status ?? 'wartend',
  }
}

export type NeuerWartelistenEintrag = {
  eventId: string
  vorname: string
  nachname: string
  email: string
  telefon?: string
  anzahlTickets: number
  menuOptionen?: unknown
}

export async function eintragenInWarteliste(
  input: NeuerWartelistenEintrag,
): Promise<WartelistenEintrag> {
  const fields: WartelisteFields = {
    Event: [input.eventId],
    Vorname: input.vorname.trim(),
    Nachname: input.nachname.trim(),
    Email: input.email.trim().toLowerCase(),
    Telefon: input.telefon?.trim() || undefined,
    AnzahlTickets: input.anzahlTickets,
    MenuOptionenJSON: input.menuOptionen ? JSON.stringify(input.menuOptionen) : undefined,
    EingetretenAm: new Date().toISOString(),
    Status: 'wartend',
  }
  const created = await createOne<WartelisteFields>(TABLES.Warteliste, fields)
  return toEintrag(created)
}

/**
 * Alle Einträge für einen Event, älteste zuerst.
 * Für Admin-Seite /admin/events/[id]/warteliste und n8n-Check.
 */
export async function getWartelisteByEvent(
  eventId: string,
): Promise<WartelistenEintrag[]> {
  const records = await listAll<WartelisteFields>(TABLES.Warteliste, {
    filterByFormula: `SEARCH("${escapeAirtableValue(eventId)}", ARRAYJOIN({Event}))`,
    sort: [{ field: 'EingetretenAm', direction: 'asc' }],
  })
  return records.map(toEintrag)
}

/**
 * Nächster Eintrag, der benachrichtigt werden kann (FIFO auf Status="wartend").
 * Wird vom n8n-Webhook /api/warteliste/check aufgerufen.
 */
export async function getNaechsterWartender(
  eventId: string,
): Promise<WartelistenEintrag | null> {
  const safe = escapeAirtableValue(eventId)
  const records = await listAll<WartelisteFields>(TABLES.Warteliste, {
    filterByFormula: `AND(SEARCH("${safe}", ARRAYJOIN({Event})), {Status} = "wartend")`,
    sort: [{ field: 'EingetretenAm', direction: 'asc' }],
    maxRecords: 1,
  })
  if (!records[0]) return null
  return toEintrag(records[0])
}

export async function setWartelistenStatus(
  id: string,
  status: WartelistenEintrag['status'],
  extra: { benachrichtigtAm?: Date } = {},
): Promise<void> {
  const fields: WartelisteFields = { Status: status }
  if (extra.benachrichtigtAm) {
    fields.BenachrichtigtAm = extra.benachrichtigtAm.toISOString()
  }
  await updateOne(TABLES.Warteliste, id, fields)
}
