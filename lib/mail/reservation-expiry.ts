/**
 * Reservierungs-Ablauf — Business-Logic.
 *
 * Findet Buchungen mit Status "Reserviert", deren Ablauf_Reservierung
 * abgelaufen ist, setzt sie auf "Abgelaufen" und gibt das Kontingent
 * wieder frei.
 *
 * Die Ablauf-Zeit wird beim Checkout gesetzt (createReservation → +30 min).
 * Dieser Cron räumt nicht-bezahlte Reservierungen auf und verhindert
 * Phantom-Blockaden im Kontingent.
 *
 * Wird aus /api/cron/reservation-expiry aufgerufen (alle 5 Minuten).
 */

import {
  getAlleBuchungen,
  setBuchungStatus,
} from '@/lib/airtable/buchungen'
import { getEventById, updateEvent } from '@/lib/airtable/events'

export type ReservationExpirySummary = {
  checkedReservations: number
  expiredReservations: number
  restoredKontingent: number
  errors: number
  details: {
    buchungId: string
    eventId: string | null
    eventName: string | null
    anzahlTickets: number
    ablaufZeit: string | null
    action: 'expired' | 'error'
    error?: string
  }[]
}

export async function runReservationExpiry(params: {
  now?: Date
  dryRun?: boolean
}): Promise<ReservationExpirySummary> {
  const now = params.now ?? new Date()
  const dryRun = params.dryRun ?? false

  const summary: ReservationExpirySummary = {
    checkedReservations: 0,
    expiredReservations: 0,
    restoredKontingent: 0,
    errors: 0,
    details: [],
  }

  // Alle Reservierungen laden
  const reservierungen = await getAlleBuchungen({ status: 'Reserviert' })
  summary.checkedReservations = reservierungen.length

  for (const buchung of reservierungen) {
    // Prüfe ob Ablauf-Zeit überschritten
    if (!buchung.ablaufReservierung) {
      // Kein Ablauf gesetzt — als Fallback nach 30min ab Buchungsdatum
      if (buchung.buchungsdatum) {
        const fallbackAblauf = new Date(
          buchung.buchungsdatum.getTime() + 30 * 60 * 1000,
        )
        if (now < fallbackAblauf) continue
      } else {
        continue
      }
    } else if (now < buchung.ablaufReservierung) {
      continue
    }

    // Reservierung ist abgelaufen
    if (dryRun) {
      summary.expiredReservations++
      summary.restoredKontingent += buchung.anzahlTickets
      summary.details.push({
        buchungId: buchung.id,
        eventId: buchung.eventId,
        eventName: buchung.eventName,
        anzahlTickets: buchung.anzahlTickets,
        ablaufZeit: buchung.ablaufReservierung?.toISOString() ?? null,
        action: 'expired',
      })
      continue
    }

    try {
      // Status auf Abgelaufen setzen
      await setBuchungStatus(buchung.id, 'Abgelaufen', {
        Notizen: [
          buchung.notizen ?? '',
          `[Auto-Ablauf ${now.toISOString().slice(0, 16)}] Reservierung nicht bezahlt.`,
        ]
          .filter(Boolean)
          .join('\n'),
      })

      // Kontingent wiederherstellen
      if (buchung.eventId && buchung.anzahlTickets > 0) {
        const event = await getEventById(buchung.eventId)
        if (event) {
          const neuesKontingent =
            event.kontingentVerfuegbar + buchung.anzahlTickets
          // Nicht über Gesamt hinaus
          const capped = Math.min(neuesKontingent, event.kontingentGesamt)
          await updateEvent(buchung.eventId, {
            kontingentVerfuegbar: capped,
            // Wenn Event ausverkauft war und jetzt Plätze frei sind → Aktiv
            status: event.status === 'Ausverkauft' && capped > 0
              ? 'Aktiv'
              : event.status,
          })
          summary.restoredKontingent += buchung.anzahlTickets
        }
      }

      summary.expiredReservations++
      summary.details.push({
        buchungId: buchung.id,
        eventId: buchung.eventId,
        eventName: buchung.eventName,
        anzahlTickets: buchung.anzahlTickets,
        ablaufZeit: buchung.ablaufReservierung?.toISOString() ?? null,
        action: 'expired',
      })
    } catch (err) {
      summary.errors++
      summary.details.push({
        buchungId: buchung.id,
        eventId: buchung.eventId,
        eventName: buchung.eventName,
        anzahlTickets: buchung.anzahlTickets,
        ablaufZeit: buchung.ablaufReservierung?.toISOString() ?? null,
        action: 'error',
        error: err instanceof Error ? err.message : 'Unbekannt',
      })
    }
  }

  return summary
}
