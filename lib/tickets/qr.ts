/**
 * QR-Code-Helper.
 *
 * Jedes Ticket bekommt einen undurchsichtigen Token (nicht erratbar),
 * der auf dem PDF als QR-Code erscheint und am Einlass (Schritt 18)
 * gegen die Airtable-Tickets-Tabelle geprüft wird. Der Token ist nicht
 * die Airtable-Record-ID — er lässt sich rotieren, ohne das ganze
 * Record-System zu tangieren.
 *
 * Format: MZNT-<buchungsnummer>-<index>-<random6>
 */

import { randomBytes } from 'node:crypto'
import QRCode from 'qrcode'

export function generateTicketQrToken(
  buchungsnummerLabel: string,
  index: number,
): string {
  const kern = buchungsnummerLabel.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const rand = randomBytes(4).toString('hex').toUpperCase().slice(0, 6)
  return `MZNT-${kern}-${String(index).padStart(2, '0')}-${rand}`
}

/**
 * Rendert den QR-Token als PNG-DataURL — für die PDF-Generierung.
 * errorCorrectionLevel M ist ein guter Kompromiss zwischen Robustheit
 * und Code-Dichte auf gedruckten Tickets.
 */
export async function renderQrDataUrl(token: string): Promise<string> {
  return QRCode.toDataURL(token, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 320,
    color: {
      dark: '#0a0a0a',
      light: '#ffffff',
    },
  })
}
