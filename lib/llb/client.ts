/**
 * LLB-Client (server-only, Stub).
 *
 * Die LLB (Liechtensteinische Landesbank) bietet aktuell noch keine
 * selbstbedienbare Payment-API für unseren Use-Case. Der Flow ist:
 *
 *   1. Kunde wählt "Banküberweisung" im Checkout.
 *   2. Wir erstellen eine Reservation mit Status "Reserviert" und
 *      generieren eine Zahlungsreferenz (MZN-YYYY-NNNN).
 *   3. Kunde bekommt IBAN + Referenz angezeigt und per Mail.
 *   4. Finanzadmin importiert CAMT.053-Auszüge oder prüft manuell und
 *      bestätigt die Zahlung über /admin/finanzen oder den
 *      Confirm-Endpoint (siehe app/api/admin/buchungen/[id]/confirm-llb).
 *
 * Sobald die LLB eine API liefert (oder wir Open-Banking via bLink
 * anbinden), wandert der Abgleich hier hinein — der Rest der App bleibt
 * unverändert, weil wir nur den Status in Airtable umschreiben.
 */

export type LLBKonfiguration = {
  iban: string
  kontoinhaber: string
  bic?: string
  bank?: string
}

/**
 * Liefert die anzuzeigende LLB-Kontoverbindung. Werte kommen aus
 * Airtable-Seiteninhalten (Keys: llb_iban, llb_kontoinhaber, llb_bic)
 * — dort kann sie der Admin ohne Deploy ändern. Der LLB-Helper selbst
 * kennt keine Env-Vars.
 */
export function isLLBConfigured(): boolean {
  // Sobald eine LLB-API angebunden wird, prüfen wir hier auf den Token.
  return Boolean(process.env.LLB_API_TOKEN)
}

/**
 * Baut eine strukturierte Zahlungsreferenz für die LLB-Überweisung.
 * Format: MZN-YYYY-NNNN. Wird sowohl auf der Bestätigungsseite als auch
 * im späteren CAMT-Import zum Matching verwendet.
 */
export function formatZahlungsreferenz(
  buchungsnummer: number | null | undefined,
  jahr: number = new Date().getFullYear(),
): string | null {
  if (buchungsnummer == null) return null
  return `MZN-${jahr}-${String(buchungsnummer).padStart(4, '0')}`
}

/**
 * Platzhalter: Parst einen CAMT.053-XML-Auszug und gibt Zeilen mit
 * erkannter Zahlungsreferenz zurück. Wird in einem späteren Schritt
 * implementiert, sobald wir echte Auszüge haben.
 */
export type CamtMatch = {
  referenz: string
  betrag: number
  datum: Date
  absender: string | null
}

export async function parseCamt053(_xml: string): Promise<CamtMatch[]> {
  // TODO: Schritt 11.2 — echte CAMT-Parser-Implementation.
  return []
}
