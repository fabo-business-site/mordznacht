/**
 * Tickets-Wrapper.
 *
 * Ein Ticket-Record pro physischem Sitzplatz (1 Buchung → n Tickets).
 * Wird nach erfolgreicher Zahlung von lib/tickets/fulfill.ts angelegt —
 * der Eintrag trägt den QR-Token, mit dem der Scanner am Einlass den
 * Platz bestätigt (Schritt 18).
 */

import { createMany, findOne, getById, listAll, updateOne } from './client'
import { TABLES } from './tables'

export type TicketMenuOption = 'Standard' | 'Vegetarisch' | 'Allergie'
export type TicketStatus = 'Aktiv' | 'Storniert' | 'Entwertet'

export type Ticket = {
  id: string
  ticketId: number | null
  buchungsnummer: string | null
  vorname: string | null
  nachname: string | null
  menuoption: TicketMenuOption
  allergieNotiz: string | null
  status: TicketStatus
  buchungId: string | null
  qrCode: string | null
  pdfUrl: string | null
  erstelltAm: Date | null
  entwertetAm: Date | null
  entwertetVonId: string | null
}

type TicketFields = {
  Ticket_ID?: number
  Buchungsnummer?: string
  Vorname?: string
  Nachname?: string
  Menuoption?: TicketMenuOption
  Allergie_Notiz?: string
  Status?: TicketStatus
  Buchung?: string[]
  QRCode?: string
  PDFUrl?: string
  Erstellt_Am?: string
  EntwertetAm?: string
  EntwertetVon?: string[]
}

function rowToTicket(r: { id: string; fields: TicketFields }): Ticket {
  return {
    id: r.id,
    ticketId: r.fields.Ticket_ID ?? null,
    buchungsnummer: r.fields.Buchungsnummer ?? null,
    vorname: r.fields.Vorname ?? null,
    nachname: r.fields.Nachname ?? null,
    menuoption: r.fields.Menuoption ?? 'Standard',
    allergieNotiz: r.fields.Allergie_Notiz ?? null,
    status: r.fields.Status ?? 'Aktiv',
    buchungId: r.fields.Buchung?.[0] ?? null,
    qrCode: r.fields.QRCode ?? null,
    pdfUrl: r.fields.PDFUrl ?? null,
    erstelltAm: r.fields.Erstellt_Am ? new Date(r.fields.Erstellt_Am) : null,
    entwertetAm: r.fields.EntwertetAm ? new Date(r.fields.EntwertetAm) : null,
    entwertetVonId: r.fields.EntwertetVon?.[0] ?? null,
  }
}

export async function getTicketById(id: string): Promise<Ticket | null> {
  const record = await getById<TicketFields>(TABLES.Tickets, id)
  return record ? rowToTicket(record) : null
}

/**
 * Entwertet ein Ticket am Einlass (Schritt 18).
 * - Status wird auf "Entwertet" gesetzt.
 * - EntwertetAm bekommt den aktuellen Zeitpunkt.
 * - EntwertetVon verlinkt den Scanner-User (Airtable-Record-ID).
 */
export async function entwerteTicket(
  ticketId: string,
  scannerUserId: string | null,
): Promise<Ticket> {
  const fields: Partial<TicketFields> = {
    Status: 'Entwertet',
    EntwertetAm: new Date().toISOString(),
  }
  if (scannerUserId) {
    fields.EntwertetVon = [scannerUserId]
  }
  const updated = await updateOne<TicketFields>(TABLES.Tickets, ticketId, fields)
  return rowToTicket(updated)
}

export type CreateTicketInput = {
  buchungId: string
  buchungsnummer: string
  vorname: string
  nachname: string
  menuoption: TicketMenuOption
  allergieNotiz?: string
  qrCode: string
}

export async function createTicketsForBuchung(
  inputs: CreateTicketInput[],
): Promise<Ticket[]> {
  if (inputs.length === 0) return []
  const rows: Partial<TicketFields>[] = inputs.map((t) => ({
    Buchung: [t.buchungId],
    Buchungsnummer: t.buchungsnummer,
    Vorname: t.vorname,
    Nachname: t.nachname,
    Menuoption: t.menuoption,
    Allergie_Notiz: t.allergieNotiz,
    Status: 'Aktiv' as TicketStatus,
    QRCode: t.qrCode,
  }))
  const created = await createMany<TicketFields>(TABLES.Tickets, rows)
  return created.map(rowToTicket)
}

export async function updateTicketPdfUrl(
  ticketId: string,
  pdfUrl: string,
): Promise<void> {
  await updateOne<TicketFields>(TABLES.Tickets, ticketId, { PDFUrl: pdfUrl })
}

export async function getTicketByQr(qrCode: string): Promise<Ticket | null> {
  const escaped = qrCode.replace(/"/g, '\\"')
  const record = await findOne<TicketFields>(
    TABLES.Tickets,
    `{QRCode} = "${escaped}"`,
  )
  return record ? rowToTicket(record) : null
}

export async function getTicketsForBuchung(buchungId: string): Promise<Ticket[]> {
  const records = await listAll<TicketFields>(TABLES.Tickets, {
    filterByFormula: `FIND("${buchungId}", ARRAYJOIN({Buchung})) > 0`,
  })
  return records.map(rowToTicket)
}

export async function markTicketStorniert(ticketId: string): Promise<void> {
  await updateOne<TicketFields>(TABLES.Tickets, ticketId, {
    Status: 'Storniert',
  })
}
