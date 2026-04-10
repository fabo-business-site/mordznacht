/**
 * Resend-Client (server-only).
 *
 * Dünner Wrapper um die Resend-SDK mit idempotenter Lazy-Instanziierung.
 * Falls RESEND_API_KEY fehlt, liefert `isMailConfigured()` false — die
 * Sender-Funktionen in lib/mail/send.ts schreiben dann nur eine Log-Zeile
 * und geben `{sent: false}` zurück, der Rest der Flows läuft unverändert
 * weiter. Sobald der Key nachgereicht wird, beginnt der Versand ohne
 * Codechange.
 */

import { Resend } from 'resend'

let cached: Resend | null = null

export function isMailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

export function getResend(): Resend {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error('RESEND_API_KEY ist nicht gesetzt.')
  if (cached) return cached
  cached = new Resend(key)
  return cached
}

/**
 * Absender-Adresse fürs From-Feld. Resend erlaubt das Format
 * "Anzeigename <noreply@domain>".
 */
export function mailFrom(): string {
  const addr = process.env.EMAIL_FROM ?? 'noreply@mordznacht.com'
  return `Mord'Z'Nacht <${addr}>`
}

/**
 * Adminsseitige Benachrichtigungen (Kontaktformular, Gruppen, Exklusiv,
 * Bewertungen). Liest MAIL_ADMIN_TO oder fällt auf info@mordznacht.com
 * zurück. Komma-separierte Liste ist erlaubt.
 */
export function adminRecipients(): string[] {
  const raw = process.env.MAIL_ADMIN_TO ?? 'info@mordznacht.com'
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}
