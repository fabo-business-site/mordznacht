/**
 * High-Level Mail-Sender.
 *
 * Jede exportierte Funktion:
 *  - checkt isMailConfigured() und loggt einen Dry-Run wenn kein Key
 *  - liefert ein einheitliches `{sent: boolean, id?: string, error?: string}`
 *  - wirft NIEMALS — der Caller (Webhook, API-Route) soll beim
 *    Mail-Fehler nicht scheitern.
 */

import {
  getBuchungById,
  getEventById,
  parseKundenName,
  type Buchung,
} from '@/lib/airtable'
import { formatZahlungsreferenz } from '@/lib/llb/client'
import {
  adminRecipients,
  getResend,
  isMailConfigured,
  mailFrom,
} from './client'
import {
  buchungsbestaetigungTemplate,
  eventAbsageTemplate,
  eventReminderTemplate,
  gutscheinEmpfaengerTemplate,
  gutscheinKaeuferTemplate,
  kontaktNotificationTemplate,
  llbInstruktionenTemplate,
  mindestbelegungWarnungTemplate,
  wartelisteBestaetigungTemplate,
  wartelistePlatzFreiTemplate,
  type BuchungsbestaetigungData,
  type EventAbsageData,
  type EventReminderData,
  type GutscheinEmpfaengerData,
  type GutscheinKaeuferData,
  type KontaktNotificationData,
  type LlbInstruktionenData,
  type MindestbelegungWarnungData,
  type WartelisteBestaetigungData,
  type WartelistePlatzFreiData,
} from './templates'

function formatEventDatum(datum: Date | null): string | null {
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

export type SendResult =
  | { sent: true; id?: string }
  | { sent: false; error: string; dryRun?: boolean }

type Attachment = {
  filename: string
  content: Buffer
  contentType?: string
}

type SendArgs = {
  to: string | string[]
  replyTo?: string
  subject: string
  html: string
  text: string
  attachments?: Attachment[]
}

async function baseSend(args: SendArgs): Promise<SendResult> {
  if (!isMailConfigured()) {
    console.warn(
      '[mail] RESEND_API_KEY fehlt — Dry-Run für:',
      args.subject,
      '→',
      Array.isArray(args.to) ? args.to.join(', ') : args.to,
    )
    return { sent: false, error: 'Mail nicht konfiguriert.', dryRun: true }
  }
  try {
    const resend = getResend()
    const { data, error } = await resend.emails.send({
      from: mailFrom(),
      to: args.to,
      subject: args.subject,
      html: args.html,
      text: args.text,
      replyTo: args.replyTo,
      attachments: args.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
        contentType: a.contentType,
      })),
    })
    if (error) {
      console.error('[mail] Resend-Fehler', error)
      return { sent: false, error: error.message ?? 'Resend-Fehler' }
    }
    return { sent: true, id: data?.id }
  } catch (err) {
    console.error('[mail] Versand fehlgeschlagen', err)
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Unbekannt',
    }
  }
}

/**
 * Bestätigung nach erfolgreicher Zahlung (Stripe oder LLB-Confirm).
 * PDF wird als Attachment mitgeschickt. Falls Cloudinary-URL vorhanden
 * ist, wird sie zusätzlich im Template verlinkt.
 */
export async function sendBuchungsbestaetigung(args: {
  to: string
  data: BuchungsbestaetigungData
  pdfBuffer?: Buffer
}): Promise<SendResult> {
  const tpl = buchungsbestaetigungTemplate(args.data)
  const attachments: Attachment[] | undefined = args.pdfBuffer
    ? [
        {
          filename: `Tickets-${args.data.buchungsnummerLabel}.pdf`,
          content: args.pdfBuffer,
          contentType: 'application/pdf',
        },
      ]
    : undefined
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    attachments,
  })
}

/**
 * LLB-Zahlungsanweisungen — direkt nach Erstellen der Reservation.
 * Enthält IBAN + strukturierte Zahlungsreferenz.
 */
export async function sendLlbInstruktionen(args: {
  to: string
  data: LlbInstruktionenData
}): Promise<SendResult> {
  const tpl = llbInstruktionenTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}

/**
 * Convenience-Wrapper: Lädt Buchung + Event aus Airtable, baut die
 * Template-Daten und versendet die Bestätigungsmail inklusive PDF.
 * Wird aus Stripe-Webhook und Admin-LLB-Confirm aufgerufen.
 */
export async function sendBuchungsbestaetigungForBuchung(args: {
  buchungId: string
  pdfBuffer?: Buffer
  pdfUrl?: string | null
  buchungHint?: Buchung
}): Promise<SendResult> {
  const buchung = args.buchungHint ?? (await getBuchungById(args.buchungId))
  if (!buchung) {
    return { sent: false, error: `Buchung ${args.buchungId} nicht gefunden.` }
  }
  if (!buchung.kundeEmail) {
    return { sent: false, error: 'Kunde hat keine E-Mail-Adresse.' }
  }
  const event = buchung.eventId ? await getEventById(buchung.eventId) : null
  const label =
    formatZahlungsreferenz(buchung.buchungsnummer) ?? buchung.id
  const { vorname, nachname } = parseKundenName(
    buchung.notizen,
    buchung.kundeEmail,
  )
  return sendBuchungsbestaetigung({
    to: buchung.kundeEmail,
    data: {
      buchungsnummerLabel: label,
      kundeName: `${vorname} ${nachname}`.trim() || 'Gast',
      eventName: buchung.eventName ?? event?.name ?? "Mord'Z'Nacht",
      eventDatum: formatEventDatum(event?.datum ?? null),
      eventUhrzeit: event?.uhrzeit ?? null,
      restaurantName: event?.restaurantName ?? null,
      anzahlTickets: buchung.anzahlTickets,
      endbetrag: buchung.endbetrag,
      pdfUrl: args.pdfUrl ?? null,
    },
    pdfBuffer: args.pdfBuffer,
  })
}

/**
 * Convenience-Wrapper: Versendet die LLB-Zahlungsanweisungen. IBAN +
 * Kontoinhaber kommen aus Seiteninhalten (Keys: llb_iban, llb_kontoinhaber).
 */
export async function sendLlbInstruktionenForBuchung(args: {
  buchungId: string
  iban: string
  kontoinhaber: string
  buchungHint?: Buchung
}): Promise<SendResult> {
  const buchung = args.buchungHint ?? (await getBuchungById(args.buchungId))
  if (!buchung) {
    return { sent: false, error: `Buchung ${args.buchungId} nicht gefunden.` }
  }
  if (!buchung.kundeEmail) {
    return { sent: false, error: 'Kunde hat keine E-Mail-Adresse.' }
  }
  const event = buchung.eventId ? await getEventById(buchung.eventId) : null
  const label =
    formatZahlungsreferenz(buchung.buchungsnummer) ?? buchung.id
  const { vorname, nachname } = parseKundenName(
    buchung.notizen,
    buchung.kundeEmail,
  )
  return sendLlbInstruktionen({
    to: buchung.kundeEmail,
    data: {
      buchungsnummerLabel: label,
      kundeName: `${vorname} ${nachname}`.trim() || 'Gast',
      eventName: buchung.eventName ?? event?.name ?? "Mord'Z'Nacht",
      eventDatum: formatEventDatum(event?.datum ?? null),
      eventUhrzeit: event?.uhrzeit ?? null,
      anzahlTickets: buchung.anzahlTickets,
      endbetrag: buchung.endbetrag,
      iban: args.iban,
      kontoinhaber: args.kontoinhaber,
      zahlungsreferenz: label,
    },
  })
}

/**
 * Gutschein-Bestätigung für den Käufer — mit PDF-Anhang.
 */
export async function sendGutscheinKaeufer(args: {
  to: string
  data: GutscheinKaeuferData
  pdfBuffer: Buffer
}): Promise<SendResult> {
  const tpl = gutscheinKaeuferTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    attachments: [
      {
        filename: `Gutschein-${args.data.code}.pdf`,
        content: args.pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  })
}

/**
 * Gutschein-Geschenkmail an den Empfänger — mit PDF-Anhang.
 */
export async function sendGutscheinEmpfaenger(args: {
  to: string
  data: GutscheinEmpfaengerData
  pdfBuffer: Buffer
}): Promise<SendResult> {
  const tpl = gutscheinEmpfaengerTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    attachments: [
      {
        filename: `Gutschein-${args.data.code}.pdf`,
        content: args.pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  })
}

/**
 * Event-Reminder an den Kunden — X Tage vor Event-Datum.
 * Wird aus dem Cron-Job /api/cron/reminders aufgerufen.
 */
export async function sendEventReminder(args: {
  to: string
  data: EventReminderData
}): Promise<SendResult> {
  const tpl = eventReminderTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}

/**
 * Benachrichtigung an das Admin-Postfach bei neuer Kontakt-Anfrage.
 */
export async function sendKontaktNotification(args: {
  data: KontaktNotificationData
}): Promise<SendResult> {
  const tpl = kontaktNotificationTemplate(args.data)
  return baseSend({
    to: adminRecipients(),
    replyTo: args.data.email,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}

/**
 * Admin-Warnung: Mindestbelegung nicht erreicht.
 * Wird aus dem Cron-Job /api/cron/mindestbelegung aufgerufen.
 */
export async function sendMindestbelegungWarnung(args: {
  data: MindestbelegungWarnungData
}): Promise<SendResult> {
  const tpl = mindestbelegungWarnungTemplate(args.data)
  return baseSend({
    to: adminRecipients(),
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}

/**
 * Kundenbenachrichtigung bei Event-Absage.
 * Wird aus der Mindestbelegung-Logic oder Admin-Absage aufgerufen.
 */
export async function sendEventAbsage(args: {
  to: string
  data: EventAbsageData
}): Promise<SendResult> {
  const tpl = eventAbsageTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}

/**
 * Bestätigung an Kunden nach Eintragung in die Warteliste.
 */
export async function sendWartelisteBestaetigung(args: {
  to: string
  data: WartelisteBestaetigungData
}): Promise<SendResult> {
  const tpl = wartelisteBestaetigungTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}

/**
 * Benachrichtigung an Kunden, wenn ein Platz frei geworden ist.
 * Enthält direkten Buchungs-Link mit 24h-Frist.
 */
export async function sendWartelistePlatzFrei(args: {
  to: string
  data: WartelistePlatzFreiData
}): Promise<SendResult> {
  const tpl = wartelistePlatzFreiTemplate(args.data)
  return baseSend({
    to: args.to,
    replyTo: 'tickets@mordznacht.com',
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
  })
}
