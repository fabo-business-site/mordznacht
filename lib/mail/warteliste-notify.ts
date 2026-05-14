/**
 * Warteliste-Notification — Business-Logic.
 *
 * Zwei Aufgaben:
 *
 * 1. **Benachrichtigung**: Wenn Plätze frei werden, den nächsten Wartenden
 *    (FIFO) benachrichtigen und Status auf "benachrichtigt" setzen.
 *    Wird aus dem Cron /api/cron/warteliste aufgerufen.
 *
 * 2. **Ablauf**: Benachrichtigungen, die älter als `warteliste_frist_stunden`
 *    sind und wo der Wartende nicht gebucht hat, auf "abgelaufen" setzen und
 *    den nächsten Wartenden benachrichtigen.
 *
 * Konfiguration über Einstellungen-Tabelle:
 *   - warteliste_frist_stunden (Default 24)
 */

import { getKommendeEvents } from '@/lib/airtable/events'
import {
  getWartelisteByEvent,
  getNaechsterWartender,
  setWartelistenStatus,
} from '@/lib/airtable/warteliste'
import { getEinstellungen, getNumber } from '@/lib/airtable/einstellungen'
import { sendWartelistePlatzFrei } from './send'
import { formatDatum } from '@/lib/utils/date'
import { absoluteUrl } from '@/lib/seo/siteConfig'

export type WartelisteSummary = {
  checkedEvents: number
  expiredEntries: number
  notifiedEntries: number
  mailsSent: number
  mailsFailed: number
  details: {
    eventId: string
    eventName: string
    action: 'expired' | 'notified' | 'skipped'
    eintragId: string
    email: string
    error?: string
  }[]
}

/**
 * Haupt-Cron-Funktion: Prüft für alle aktiven/ausverkauften Events ob
 * Wartelisten-Einträge ablaufen oder benachrichtigt werden können.
 */
export async function runWartelisteCheck(params: {
  now?: Date
  dryRun?: boolean
}): Promise<WartelisteSummary> {
  const now = params.now ?? new Date()
  const dryRun = params.dryRun ?? false

  const summary: WartelisteSummary = {
    checkedEvents: 0,
    expiredEntries: 0,
    notifiedEntries: 0,
    mailsSent: 0,
    mailsFailed: 0,
    details: [],
  }

  const einstellungen = await getEinstellungen()
  const fristStunden = getNumber(einstellungen, 'warteliste_frist_stunden')

  const events = await getKommendeEvents()
  summary.checkedEvents = events.length

  for (const event of events) {
    const eintraege = await getWartelisteByEvent(event.id)

    // Phase 1: Abgelaufene Benachrichtigungen behandeln
    for (const eintrag of eintraege) {
      if (eintrag.status !== 'benachrichtigt') continue
      if (!eintrag.benachrichtigtAm) continue

      const ablaufZeit = new Date(
        eintrag.benachrichtigtAm.getTime() + fristStunden * 60 * 60 * 1000,
      )

      if (now >= ablaufZeit) {
        // Frist abgelaufen
        if (!dryRun) {
          await setWartelistenStatus(eintrag.id, 'abgelaufen')
        }
        summary.expiredEntries++
        summary.details.push({
          eventId: event.id,
          eventName: event.name,
          action: 'expired',
          eintragId: eintrag.id,
          email: eintrag.email,
        })
      }
    }

    // Phase 2: Prüfe ob Plätze frei und kein bereits Benachrichtigter aktiv
    const hatAktiveBenachrichtigung = eintraege.some(
      (e) =>
        e.status === 'benachrichtigt' &&
        e.benachrichtigtAm &&
        now <
          new Date(
            e.benachrichtigtAm.getTime() + fristStunden * 60 * 60 * 1000,
          ),
    )

    if (hatAktiveBenachrichtigung) {
      // Jemand wurde bereits benachrichtigt und die Frist läuft noch
      continue
    }

    // Prüfe ob Plätze verfügbar
    if (event.kontingentVerfuegbar <= 0) continue

    // Nächsten Wartenden finden
    const naechster = await getNaechsterWartender(event.id)
    if (!naechster) continue

    // Prüfe ob genug Plätze für die gewünschte Anzahl
    if (naechster.anzahlTickets > event.kontingentVerfuegbar) {
      summary.details.push({
        eventId: event.id,
        eventName: event.name,
        action: 'skipped',
        eintragId: naechster.id,
        email: naechster.email,
        error: `Zu wenig Plätze: ${event.kontingentVerfuegbar} frei, ${naechster.anzahlTickets} gewünscht`,
      })
      continue
    }

    // Benachrichtigen
    if (!dryRun) {
      const buchungsUrl = absoluteUrl(`/tickets/${event.id}/checkout`)
      const result = await sendWartelistePlatzFrei({
        to: naechster.email,
        data: {
          vorname: naechster.vorname,
          eventName: event.name,
          eventDatum: formatDatum(event.datum),
          eventUhrzeit: event.uhrzeit,
          restaurantName: event.restaurantName,
          anzahlTickets: naechster.anzahlTickets,
          buchungsUrl,
          fristStunden,
        },
      })

      if (result.sent) {
        await setWartelistenStatus(naechster.id, 'benachrichtigt', {
          benachrichtigtAm: now,
        })
        summary.notifiedEntries++
        summary.mailsSent++
        summary.details.push({
          eventId: event.id,
          eventName: event.name,
          action: 'notified',
          eintragId: naechster.id,
          email: naechster.email,
        })
      } else {
        summary.mailsFailed++
        summary.details.push({
          eventId: event.id,
          eventName: event.name,
          action: 'notified',
          eintragId: naechster.id,
          email: naechster.email,
          error: result.error,
        })
      }
    } else {
      summary.notifiedEntries++
      summary.mailsSent++
      summary.details.push({
        eventId: event.id,
        eventName: event.name,
        action: 'notified',
        eintragId: naechster.id,
        email: naechster.email,
      })
    }
  }

  return summary
}
