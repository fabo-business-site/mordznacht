/**
 * Mindestbelegung-Check — Business-Logic.
 *
 * Wird aus dem Cron-Job /api/cron/mindestbelegung aufgerufen. Prüft für
 * jedes aktive Event, ob die Belegung unter der konfigurierbaren Schwelle
 * liegt, und sendet bei Bedarf eine Admin-Warnung.
 *
 * Konfiguration über Einstellungen-Tabelle:
 *   - mindestbelegung_warnschwelle_tage (Default 14): ab wie vielen Tagen
 *     vor Event wird die Warnung aktiv
 *   - Die Mindestbelegung in Prozent wird als 50% Default genommen;
 *     kann in Zukunft als Einstellung oder Event-Feld ergänzt werden.
 *
 * Idempotenz: Wie bei Reminders kein Versand-Marker — der Cron läuft
 * einmal täglich und die Admin-Mail ist informativ, nicht transaktional.
 */

import { getKommendeEvents } from '@/lib/airtable/events'
import { getAlleBuchungen, type Buchung } from '@/lib/airtable/buchungen'
import { getEinstellungen, getNumber } from '@/lib/airtable/einstellungen'
import { formatDatum } from '@/lib/utils/date'
import { sendMindestbelegungWarnung } from './send'

/** Default-Schwelle in Prozent. */
const DEFAULT_SCHWELLE_PROZENT = 50

/** Offsets (Tage vor Event), an denen die Warnung gesendet wird. */
const WARN_OFFSETS: readonly number[] = [14, 7, 3]

/**
 * Berechnet Tages-Offset (Zurich-Zeitzone) zwischen Event und jetzt.
 * Positive Werte = Event liegt in der Zukunft.
 */
function tagesOffset(eventDatum: Date, now: Date): number {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zurich',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const eventStr = fmt.format(eventDatum)
  const nowStr = fmt.format(now)
  const eventTs = Date.parse(`${eventStr}T00:00:00Z`)
  const nowTs = Date.parse(`${nowStr}T00:00:00Z`)
  return Math.round((eventTs - nowTs) / (24 * 60 * 60 * 1000))
}

export type MindestbelegungSummary = {
  checkedEvents: number
  warnedEvents: number
  mailsSent: number
  mailsFailed: number
  details: {
    eventId: string
    eventName: string
    tageBisEvent: number
    gebuchteTickets: number
    kontingentGesamt: number
    belegungProzent: number
    warned: boolean
    error?: string
  }[]
}

export async function runMindestbelegungCheck(params: {
  now?: Date
  dryRun?: boolean
  schwelleProzent?: number
}): Promise<MindestbelegungSummary> {
  const now = params.now ?? new Date()
  const dryRun = params.dryRun ?? false

  const summary: MindestbelegungSummary = {
    checkedEvents: 0,
    warnedEvents: 0,
    mailsSent: 0,
    mailsFailed: 0,
    details: [],
  }

  // Einstellungen laden für Warnschwelle
  const einstellungen = await getEinstellungen()
  const warnSchwelleTage = getNumber(
    einstellungen,
    'mindestbelegung_warnschwelle_tage',
  ) || 14
  const schwelleProzent = params.schwelleProzent ?? DEFAULT_SCHWELLE_PROZENT

  const events = await getKommendeEvents()
  summary.checkedEvents = events.length

  // Alle bezahlten Buchungen laden
  const bezahlteBuchungen = await getAlleBuchungen({ status: 'Bezahlt' })
  const byEventId = new Map<string, Buchung[]>()
  for (const b of bezahlteBuchungen) {
    if (!b.eventId) continue
    const list = byEventId.get(b.eventId) ?? []
    list.push(b)
    byEventId.set(b.eventId, list)
  }

  for (const event of events) {
    if (!event.datum || event.kontingentGesamt <= 0) continue

    const offset = tagesOffset(event.datum, now)
    // Nur prüfen wenn innerhalb des Warn-Fensters und in der Zukunft
    if (offset > warnSchwelleTage || offset < 0) continue
    // Nur an bestimmten Offset-Tagen warnen (nicht täglich spammen)
    if (!WARN_OFFSETS.includes(offset)) continue

    const buchungen = byEventId.get(event.id) ?? []
    const gebuchteTickets = buchungen.reduce(
      (sum, b) => sum + b.anzahlTickets,
      0,
    )
    const belegungProzent =
      Math.round((gebuchteTickets / event.kontingentGesamt) * 100)

    if (belegungProzent >= schwelleProzent) {
      // Belegung OK — kein Alarm
      continue
    }

    summary.warnedEvents++

    if (dryRun) {
      summary.mailsSent++
      summary.details.push({
        eventId: event.id,
        eventName: event.name,
        tageBisEvent: offset,
        gebuchteTickets,
        kontingentGesamt: event.kontingentGesamt,
        belegungProzent,
        warned: true,
      })
      continue
    }

    const result = await sendMindestbelegungWarnung({
      data: {
        eventName: event.name,
        eventDatum: formatDatum(event.datum),
        kontingentGesamt: event.kontingentGesamt,
        kontingentVerfuegbar: event.kontingentVerfuegbar,
        gebuchteTickets,
        schwelleProzent,
        tageBisEvent: offset,
      },
    })

    if (result.sent) {
      summary.mailsSent++
      summary.details.push({
        eventId: event.id,
        eventName: event.name,
        tageBisEvent: offset,
        gebuchteTickets,
        kontingentGesamt: event.kontingentGesamt,
        belegungProzent,
        warned: true,
      })
    } else {
      summary.mailsFailed++
      summary.details.push({
        eventId: event.id,
        eventName: event.name,
        tageBisEvent: offset,
        gebuchteTickets,
        kontingentGesamt: event.kontingentGesamt,
        belegungProzent,
        warned: false,
        error: result.error,
      })
    }
  }

  return summary
}
