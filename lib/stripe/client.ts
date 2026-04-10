/**
 * Stripe-Client (server-only).
 *
 * Liefert eine lazy-instantiated Stripe-Instanz. Wir loggen nicht direkt
 * den Key — falls er fehlt, werfen wir, damit die Aufruferseite sauber
 * 503 zurückgeben kann.
 *
 * Solange STRIPE_SECRET_KEY nicht gesetzt ist, sind alle Stripe-Routen
 * 503-Stubs — der Rest der Seite läuft normal weiter (LLB-Flow + reine
 * Anzeige). Sobald der Key kommt, wird Stripe ohne weiteren Codechange
 * aktiv.
 */

import Stripe from 'stripe'

let cached: Stripe | null = null

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY ist nicht gesetzt.')
  }
  if (cached) return cached
  cached = new Stripe(key, {
    apiVersion: '2025-02-24.acacia',
    typescript: true,
    appInfo: {
      name: "Mord'Z'Nacht",
      url: 'https://mordznacht.com',
    },
  })
  return cached
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY)
}
