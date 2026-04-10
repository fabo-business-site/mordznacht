/**
 * Fulfill-Orchestrator.
 *
 * Wird nach erfolgreicher Zahlung aufgerufen (Stripe-Webhook bzw.
 * Admin-LLB-Confirm). Schritte:
 *
 *   1. Buchung + Event frisch aus Airtable laden.
 *   2. Ein Ticket-Record pro Sitzplatz anlegen (Menü-Verteilung aus
 *      Anzahl_Standard/Vegetarisch/Allergie). Jedes Ticket bekommt
 *      einen undurchsichtigen QR-Token.
 *   3. PDF mit Deckblatt + einem Ticket pro Seite generieren.
 *   4. PDF (falls Cloudinary konfiguriert) hochladen und die URL auf
 *      jedem Ticket hinterlegen.
 *
 * Idempotent: wenn bereits Tickets zur Buchung existieren, wird nur
 * die bereits vorhandene PDF-URL zurückgegeben und kein zweites Mal
 * angelegt.
 *
 * Das Versenden der Mail passiert nicht hier — das erledigt Schritt 13
 * (lib/mail + Resend-Templates) mit dem Buffer dieses Moduls oder der
 * Cloudinary-URL.
 */

import {
  createTicketsForBuchung,
  getBuchungById,
  getEventById,
  getTicketsForBuchung,
  parseKundenName,
  updateTicketPdfUrl,
  type Buchung,
  type Event as MznEvent,
  type Ticket,
  type TicketMenuOption,
} from '@/lib/airtable'
import { formatZahlungsreferenz } from '@/lib/llb/client'
import { isCloudinaryConfigured, uploadTicketPdf } from '@/lib/cloudinary/client'
import { generateTicketQrToken, renderQrDataUrl } from './qr'
import { buildBuchungsPdf, type PdfTicketRow } from './pdf'

export type FulfillResult = {
  buchung: Buchung
  tickets: Ticket[]
  pdfBuffer: Buffer
  pdfUrl: string | null
  reused: boolean
}

function formatDatum(datum: Date | null): string | null {
  if (!datum) return null
  try {
    return new Intl.DateTimeFormat('de-CH', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Zurich',
    }).format(datum)
  } catch {
    return datum.toISOString().slice(0, 10)
  }
}

function buildMenuVerteilung(b: Buchung): TicketMenuOption[] {
  const std = Math.max(0, b.anzahlStandard)
  const veg = Math.max(0, b.anzahlVegetarisch)
  const alg = Math.max(0, b.anzahlAllergie)
  const total = std + veg + alg
  if (total !== b.anzahlTickets) {
    // Fallback: wenn die Summen inkonsistent sind, fülle mit Standard auf.
    const fehlend = Math.max(0, b.anzahlTickets - total)
    return [
      ...Array<TicketMenuOption>(std).fill('Standard'),
      ...Array<TicketMenuOption>(veg).fill('Vegetarisch'),
      ...Array<TicketMenuOption>(alg).fill('Allergie'),
      ...Array<TicketMenuOption>(fehlend).fill('Standard'),
    ]
  }
  return [
    ...Array<TicketMenuOption>(std).fill('Standard'),
    ...Array<TicketMenuOption>(veg).fill('Vegetarisch'),
    ...Array<TicketMenuOption>(alg).fill('Allergie'),
  ]
}

export async function fulfillBuchung(buchungId: string): Promise<FulfillResult> {
  const buchung = await getBuchungById(buchungId)
  if (!buchung) throw new Error(`Buchung ${buchungId} nicht gefunden.`)

  const event: MznEvent | null = buchung.eventId
    ? await getEventById(buchung.eventId)
    : null

  const label =
    formatZahlungsreferenz(buchung.buchungsnummer) ?? buchung.id
  const { vorname: kundeVorname, nachname: kundeNachname } = parseKundenName(
    buchung.notizen,
    buchung.kundeEmail,
  )

  // Idempotenz: bestehende Tickets wiederverwenden.
  const bestehend = await getTicketsForBuchung(buchungId)
  let tickets: Ticket[] = bestehend
  let reused = bestehend.length > 0

  if (tickets.length === 0) {
    const menus = buildMenuVerteilung(buchung)
    const inputs = menus.map((menuoption, i) => ({
      buchungId,
      buchungsnummer: label,
      vorname: i === 0 ? kundeVorname : kundeVorname,
      nachname: i === 0 ? kundeNachname : kundeNachname,
      menuoption,
      allergieNotiz:
        menuoption === 'Allergie'
          ? buchung.allergieNotizGesamt ?? undefined
          : undefined,
      qrCode: generateTicketQrToken(label, i + 1),
    }))
    tickets = await createTicketsForBuchung(inputs)
    reused = false
  }

  // QR-Datenurls vorrendern (parallel) — einer pro Ticket.
  const qrRows: PdfTicketRow[] = await Promise.all(
    tickets.map(async (t) => ({
      vorname: t.vorname ?? kundeVorname,
      nachname: t.nachname ?? kundeNachname,
      menuoption: t.menuoption,
      allergieNotiz: t.allergieNotiz,
      qrToken: t.qrCode ?? '',
      qrDataUrl: await renderQrDataUrl(t.qrCode ?? label),
    })),
  )

  const pdfBuffer = await buildBuchungsPdf({
    buchungsnummerLabel: label,
    eventName: buchung.eventName ?? event?.name ?? 'Mord\u2019Z\u2019Nacht',
    eventDatum: formatDatum(event?.datum ?? null),
    eventUhrzeit: event?.uhrzeit ?? null,
    restaurantName: event?.restaurantName ?? null,
    kundeEmail: buchung.kundeEmail ?? '',
    kundeName: `${kundeVorname} ${kundeNachname}`.trim() || 'Gast',
    endbetrag: buchung.endbetrag,
    tickets: qrRows,
  })

  // Upload, wenn Cloudinary konfiguriert ist.
  let pdfUrl: string | null = null
  if (isCloudinaryConfigured()) {
    try {
      const uploaded = await uploadTicketPdf(pdfBuffer, `${label}`)
      if (uploaded) {
        pdfUrl = uploaded.url
        // URL auf allen Tickets speichern — parallel, best-effort.
        await Promise.all(
          tickets.map((t) =>
            updateTicketPdfUrl(t.id, uploaded.url).catch((err) =>
              console.error(
                '[fulfill] updateTicketPdfUrl fehlgeschlagen',
                t.id,
                err,
              ),
            ),
          ),
        )
      }
    } catch (err) {
      console.error('[fulfill] Cloudinary-Upload fehlgeschlagen', err)
    }
  }

  return { buchung, tickets, pdfBuffer, pdfUrl, reused }
}
