/**
 * Reminder-Business-Logic — Event-Erinnerungen an Kunden.
 *
 * Wird aus dem Cron-Job /api/cron/reminders aufgerufen, kann aber auch
 * manuell (Admin-Tool, Skript) getriggert werden.
 *
 * Funktionsweise:
 *   1. Lese alle Events mit Status Aktiv/Ausverkauft
 *   2. Für jeden konfigurierten Reminder-Offset (z.B. [3, 0]) filtere die
 *      Events, die genau in so vielen Tagen stattfinden
 *   3. Lade alle bezahlten Buchungen zu diesen Events
 *   4. Versende pro Buchung eine Reminder-Mail
 *
 * Idempotenz-Hinweis:
 *   Wir speichern KEINEN Versand-Marker pro Buchung. Stattdessen verlässt
 *   sich das System darauf, dass der Cron-Job einmal pro Tag läuft und das
 *   Tages-Fenster über Europe/Zurich Midnight-Grenzen berechnet wird. Läuft
 *   der Cron mehrfach am selben Tag (manueller Trigger + Cron), können
 *   Dup-Mails entstehen. Für die Betriebs-Lastprofile der Mord'Z'Nacht
 *   (einige Events/Woche, < 50 Buchungen/Event) ist das tragbar — Duplikate
 *   werden vom Admin wahrgenommen, nicht vom Ticketverkauf.
 */

import { getKommendeEvents, type Event } from '@/lib/airtable/events'
import {
  getAlleBuchungen,
  parseKundenName,
  type Buchung,
} from '@/lib/airtable/buchungen'
import { formatZahlungsreferenz } from '@/lib/llb/client'
import { sendEventReminder } from './send'

/**
 * Standard-Offsets für Reminder-Versand (in Tagen vor Event).
 *   3 Tage vorher → Orientierung + Motivation
 *   0 Tage (Event-Tag) → last-minute Erinnerung mit Einlass-Zeit
 */
export const DEFAULT_REMINDER_OFFSETS = [3, 0] as const

/** Formatiert ein Datum als vollständiger deutscher String. */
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

/**
 * Gibt den Tages-Offset zwischen `now` und `eventDatum` zurück, gemessen
 * an Mitternacht Europe/Zurich. 0 = heute, 1 = morgen, 3 = in 3 Tagen.
 * Negative Werte = in der Vergangenheit.
 *
 * Wir arbeiten mit UTC+1/+2 nicht direkt — stattdessen vergleichen wir
 * die YYYY-MM-DD-Strings in der Zürich-Zone, was für Datums-Offsets
 * ausreicht (wir brauchen keine Stundengenauigkeit).
 */
function tagesOffset(eventDatum: Date, now: Date): number {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zurich',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const eventStr = fmt.format(eventDatum) // YYYY-MM-DD
  const nowStr = fmt.format(now)
  const eventTs = Date.parse(`${eventStr}T00:00:00Z`)
  const nowTs = Date.parse(`${nowStr}T00:00:00Z`)
  return Math.round((eventTs - nowTs) / (24 * 60 * 60 * 1000))
}

export type ReminderSummary = {
  checkedEvents: number
  matchedEvents: number
  attempted: number
  sent: number
  failed: number
  skipped: number
  details: {
    buchungId: string
    eventName: string | null
    email: string | null
    offset: number
    ok: boolean
    error?: string
  }[]
}

/**
 * Hauptfunktion: iteriert über alle zukünftigen Events, filtert jene deren
 * Tages-Offset zu `now` in `offsets` enthalten ist, und versendet pro
 * bezahlter Buchung eine Erinnerungs-Mail.
 */
export async function runEventReminders(params: {
  now?: Date
  offsets?: readonly number[]
  dryRun?: boolean
}): Promise<ReminderSummary> {
  const now = params.now ?? new Date()
  const offsets = params.offsets ?? DEFAULT_REMINDER_OFFSETS
  const dryRun = params.dryRun ?? false

  const summary: ReminderSummary = {
    checkedEvents: 0,
    matchedEvents: 0,
    attempted: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    details: [],
  }

  const events = await getKommendeEvents()
  summary.checkedEvents = events.length

  // Eventos mit passendem Offset
  const matched: { event: Event; offset: number }[] = []
  for (const event of events) {
    if (!event.datum) continue
    const offset = tagesOffset(event.datum, now)
    if (offsets.includes(offset)) {
      matched.push({ event, offset })
    }
  }
  summary.matchedEvents = matched.length
  if (matched.length === 0) return summary

  // Alle bezahlten Buchungen auf einmal laden (performanter als pro Event)
  const bezahlteBuchungen = await getAlleBuchungen({ status: 'Bezahlt' })
  const byEventId = new Map<string, Buchung[]>()
  for (const b of bezahlteBuchungen) {
    if (!b.eventId) continue
    const list = byEventId.get(b.eventId) ?? []
    list.push(b)
    byEventId.set(b.eventId, list)
  }

  for (const { event, offset } of matched) {
    const buchungen = byEventId.get(event.id) ?? []
    for (const buchung of buchungen) {
      summary.attempted++
      if (!buchung.kundeEmail) {
        summary.skipped++
        summary.details.push({
          buchungId: buchung.id,
          eventName: event.name,
          email: null,
          offset,
          ok: false,
          error: 'Keine Email-Adresse.',
        })
        continue
      }
      const label =
        formatZahlungsreferenz(buchung.buchungsnummer) ?? buchung.id
      const { vorname, nachname } = parseKundenName(
        buchung.notizen,
        buchung.kundeEmail,
      )
      const kundeName = `${vorname} ${nachname}`.trim() || 'Gast'

      if (dryRun) {
        summary.sent++
        summary.details.push({
          buchungId: buchung.id,
          eventName: event.name,
          email: buchung.kundeEmail,
          offset,
          ok: true,
        })
        continue
      }

      const result = await sendEventReminder({
        to: buchung.kundeEmail,
        data: {
          buchungsnummerLabel: label,
          kundeName,
          eventName: event.name,
          eventDatum: formatEventDatum(event.datum),
          eventUhrzeit: event.uhrzeit,
          einlass: event.einlass,
          restaurantName: event.restaurantName,
          anzahlTickets: buchung.anzahlTickets,
          tageBisEvent: offset,
        },
      })
      if (result.sent) {
        summary.sent++
        summary.details.push({
          buchungId: buchung.id,
          eventName: event.name,
          email: buchung.kundeEmail,
          offset,
          ok: true,
        })
      } else {
        summary.failed++
        summary.details.push({
          buchungId: buchung.id,
          eventName: event.name,
          email: buchung.kundeEmail,
          offset,
          ok: false,
          error: result.error,
        })
      }
    }
  }

  return summary
}
