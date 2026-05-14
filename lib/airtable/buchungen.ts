/**
 * Buchungen-Wrapper.
 *
 * In Schritt 9 erstellen wir die Reservation (Status "Reserviert"), in
 * Schritt 10 (Stripe) und 11 (LLB) wird sie auf "Bezahlt" gesetzt.
 *
 * Die Buchungsnummer ist ein Airtable-AutoNumber-Feld — wir lesen sie
 * deshalb aus dem create-Response zurück.
 */

import { createOne, getById, listAll, updateOne } from './client'
import { TABLES } from './tables'
import { escapeAirtableValue } from './utils'

export type BuchungStatus = 'Reserviert' | 'Bezahlt' | 'Storniert' | 'Abgelaufen'
export type ZahlungsMethode = 'stripe' | 'llb'
export type Land = 'CH' | 'LI' | 'DE' | 'AT'

export type Buchung = {
  id: string
  buchungsnummer: number | null
  eventName: string | null
  eventId: string | null
  kundeEmail: string | null
  anzahlTickets: number
  gesamtpreis: number
  gutscheinCode: string | null
  gutscheinAbzug: number
  endbetrag: number
  status: BuchungStatus
  zahlungsmethode: ZahlungsMethode | null
  buchungsdatum: Date | null
  ablaufReservierung: Date | null
  anzahlStandard: number
  anzahlVegetarisch: number
  anzahlAllergie: number
  allergieNotizGesamt: string | null
  notizen: string | null
}

type BuchungFields = {
  Event_Name?: string
  Kunde_Email?: string
  Anzahl_Tickets?: number
  Gesamtpreis?: number
  Gutschein_Code?: string
  Gutschein_Abzug?: number
  Endbetrag?: number
  Status?: BuchungStatus
  Zahlungsreferenz?: string
  Buchungsdatum?: string
  Ablauf_Reservierung?: string
  Notizen?: string
  Event?: string[]
  KundeUser?: string[]
  Anzahl_Standard?: number
  Anzahl_Vegetarisch?: number
  Anzahl_Allergie?: number
  Allergie_Notiz_Gesamt?: string
  Strasse?: string
  Hausnummer?: string
  PLZ?: string
  Ort?: string
  Land?: Land
  AdresseZusatz?: string
  NewsletterAngemeldet?: boolean
  ZahlungsMethode?: ZahlungsMethode
  Buchungsnummer?: number
  StripeSessionID?: string
  LLBReferenz?: string
  BezahltAm?: string
  StorniertAm?: string
}

function rowToBuchung(r: { id: string; fields: BuchungFields }): Buchung {
  return {
    id: r.id,
    buchungsnummer: r.fields.Buchungsnummer ?? null,
    eventName: r.fields.Event_Name ?? null,
    eventId: r.fields.Event?.[0] ?? null,
    kundeEmail: r.fields.Kunde_Email ?? null,
    anzahlTickets: r.fields.Anzahl_Tickets ?? 0,
    gesamtpreis: r.fields.Gesamtpreis ?? 0,
    gutscheinCode: r.fields.Gutschein_Code ?? null,
    gutscheinAbzug: r.fields.Gutschein_Abzug ?? 0,
    endbetrag: r.fields.Endbetrag ?? 0,
    status: r.fields.Status ?? 'Reserviert',
    zahlungsmethode: r.fields.ZahlungsMethode ?? null,
    buchungsdatum: r.fields.Buchungsdatum ? new Date(r.fields.Buchungsdatum) : null,
    ablaufReservierung: r.fields.Ablauf_Reservierung
      ? new Date(r.fields.Ablauf_Reservierung)
      : null,
    anzahlStandard: r.fields.Anzahl_Standard ?? 0,
    anzahlVegetarisch: r.fields.Anzahl_Vegetarisch ?? 0,
    anzahlAllergie: r.fields.Anzahl_Allergie ?? 0,
    allergieNotizGesamt: r.fields.Allergie_Notiz_Gesamt ?? null,
    notizen: r.fields.Notizen ?? null,
  }
}

/**
 * Parst Vor-/Nachname aus dem Notizen-Feld, das wir beim Checkout
 * im Format `${vorname} ${nachname} | Tel: ${telefon}` ablegen.
 * Fällt auf den Kunden-Email-Localpart zurück, wenn nichts zu parsen ist.
 */
export function parseKundenName(
  notizen: string | null | undefined,
  fallbackEmail: string | null | undefined,
): { vorname: string; nachname: string } {
  if (notizen) {
    const head = notizen.split('|')[0]?.trim() ?? ''
    if (head) {
      const parts = head.split(/\s+/)
      const vorname = parts[0] ?? ''
      const nachname = parts.slice(1).join(' ')
      if (vorname && nachname) return { vorname, nachname }
      if (vorname) return { vorname, nachname: '' }
    }
  }
  const local = (fallbackEmail ?? '').split('@')[0] ?? 'Gast'
  return { vorname: local || 'Gast', nachname: '' }
}

export async function createReservation(input: {
  eventId: string
  eventName: string
  kundeEmail: string
  anzahlTickets: number
  gesamtpreis: number
  gutscheinCode?: string
  gutscheinAbzug?: number
  endbetrag: number
  zahlungsmethode: ZahlungsMethode
  anzahlStandard?: number
  anzahlVegetarisch?: number
  anzahlAllergie?: number
  allergieNotiz?: string
  notizen?: string
  newsletterAngemeldet?: boolean
}): Promise<Buchung> {
  const heute = new Date()
  const ablauf = new Date(Date.now() + 30 * 60 * 1000) // +30 min
  const fields: Partial<BuchungFields> = {
    Event: [input.eventId],
    Event_Name: input.eventName,
    Kunde_Email: input.kundeEmail,
    Anzahl_Tickets: input.anzahlTickets,
    Gesamtpreis: input.gesamtpreis,
    Gutschein_Code: input.gutscheinCode,
    Gutschein_Abzug: input.gutscheinAbzug ?? 0,
    Endbetrag: input.endbetrag,
    Status: 'Reserviert',
    Buchungsdatum: heute.toISOString().slice(0, 10),
    Ablauf_Reservierung: ablauf.toISOString(),
    ZahlungsMethode: input.zahlungsmethode,
    Anzahl_Standard: input.anzahlStandard ?? input.anzahlTickets,
    Anzahl_Vegetarisch: input.anzahlVegetarisch ?? 0,
    Anzahl_Allergie: input.anzahlAllergie ?? 0,
    Allergie_Notiz_Gesamt: input.allergieNotiz,
    Notizen: input.notizen,
    NewsletterAngemeldet: input.newsletterAngemeldet ?? false,
  }
  const created = await createOne<BuchungFields>(TABLES.Buchungen, fields)
  return rowToBuchung(created)
}

export async function getBuchungById(id: string): Promise<Buchung | null> {
  const record = await getById<BuchungFields>(TABLES.Buchungen, id)
  return record ? rowToBuchung(record) : null
}

/**
 * Admin-Listing aller Buchungen. Die Filterung (Status, Zahlungsmethode,
 * Datum, Suchtext) passiert bewusst im Application-Layer nach dem Fetch —
 * Airtable-Formeln für Status-Kombinationen + Free-Text-Suche wären fragil
 * und der Datenmix klein genug (< einige hundert Einträge pro Jahr).
 */
export type BuchungenFilter = {
  status?: BuchungStatus | 'Alle'
  zahlungsmethode?: ZahlungsMethode | 'Alle'
  vonDatum?: string // YYYY-MM-DD inkl.
  bisDatum?: string // YYYY-MM-DD inkl.
  suche?: string // matcht Email, Buchungsnummer, Event_Name
}

export async function getAlleBuchungen(
  filter: BuchungenFilter = {},
): Promise<Buchung[]> {
  const records = await listAll<BuchungFields>(TABLES.Buchungen, {
    sort: [{ field: 'Buchungsdatum', direction: 'desc' }],
  })
  let rows = records.map(rowToBuchung)

  if (filter.status && filter.status !== 'Alle') {
    rows = rows.filter((b) => b.status === filter.status)
  }
  if (filter.zahlungsmethode && filter.zahlungsmethode !== 'Alle') {
    rows = rows.filter((b) => b.zahlungsmethode === filter.zahlungsmethode)
  }
  if (filter.vonDatum) {
    const von = new Date(filter.vonDatum + 'T00:00:00Z').getTime()
    rows = rows.filter(
      (b) => b.buchungsdatum && b.buchungsdatum.getTime() >= von,
    )
  }
  if (filter.bisDatum) {
    const bis = new Date(filter.bisDatum + 'T23:59:59Z').getTime()
    rows = rows.filter(
      (b) => b.buchungsdatum && b.buchungsdatum.getTime() <= bis,
    )
  }
  if (filter.suche) {
    const q = filter.suche.toLowerCase()
    rows = rows.filter((b) => {
      return (
        (b.kundeEmail ?? '').toLowerCase().includes(q) ||
        (b.eventName ?? '').toLowerCase().includes(q) ||
        String(b.buchungsnummer ?? '').includes(q)
      )
    })
  }

  return rows
}

/**
 * Storniert eine Buchung (Status=Storniert, StorniertAm=heute).
 * Das Kontingent wird NICHT automatisch wieder erhöht — das soll der Admin
 * bewusst entscheiden (Drag&Drop Ersatz, manuell nachtragen).
 */
export async function stornoBuchung(
  id: string,
  grund?: string,
): Promise<Buchung> {
  const heute = new Date().toISOString()
  const existing = await getBuchungById(id)
  const neueNotiz = grund
    ? `${existing?.notizen ? existing.notizen + '\n' : ''}[Storno ${heute.slice(0, 10)}] ${grund}`
    : existing?.notizen ?? undefined
  const updated = await updateOne<BuchungFields>(TABLES.Buchungen, id, {
    Status: 'Storniert',
    StorniertAm: heute,
    ...(neueNotiz !== undefined ? { Notizen: neueNotiz } : {}),
  })
  return rowToBuchung(updated)
}

export async function setBuchungStatus(
  id: string,
  status: BuchungStatus,
  extra?: Partial<BuchungFields>,
): Promise<Buchung> {
  const updated = await updateOne<BuchungFields>(TABLES.Buchungen, id, {
    Status: status,
    ...(extra ?? {}),
  })
  return rowToBuchung(updated)
}

/**
 * Alle Buchungen für einen bestimmten Event (per Linked-Record SEARCH).
 * eventId wird vor der Interpolation in die Formel validiert und escaped.
 */
export async function getBuchungenByEvent(eventId: string): Promise<Buchung[]> {
  const safe = escapeAirtableValue(eventId)
  const records = await listAll<BuchungFields>(TABLES.Buchungen, {
    filterByFormula: `SEARCH("${safe}", ARRAYJOIN({Event}))`,
    sort: [{ field: 'Buchungsdatum', direction: 'desc' }],
  })
  return records.map(rowToBuchung)
}
