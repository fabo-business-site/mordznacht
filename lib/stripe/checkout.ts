/**
 * Stripe-Checkout-Session-Builder.
 *
 * Wir bauen eine Hosted Checkout Session — kein eigenes Payment-Element,
 * kein PCI-Aufwand. Stripe übernimmt Card, TWINT, Apple/Google Pay etc.
 *
 * Die Buchung muss VORHER bereits in Airtable existieren (Status
 * "Reserviert"). Im Webhook setzen wir sie auf "Bezahlt".
 */

import { getStripe } from './client'
import { siteConfig } from '@/lib/seo/siteConfig'

export type StripeSessionInput = {
  buchungId: string
  buchungsnummerLabel: string
  eventName: string
  endbetrag: number
  email: string
  anzahlTickets: number
}

export async function createStripeCheckoutSession(
  input: StripeSessionInput,
): Promise<{ id: string; url: string }> {
  const stripe = getStripe()

  // Stripe rechnet in der kleinsten Währungseinheit — CHF in Rappen.
  const amount = Math.round(input.endbetrag * 100)

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card', 'twint'],
    customer_email: input.email,
    locale: 'de',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'chf',
          unit_amount: amount,
          product_data: {
            name: `${input.eventName} — ${input.anzahlTickets} Ticket${input.anzahlTickets > 1 ? 's' : ''}`,
            description: `Buchung ${input.buchungsnummerLabel}`,
          },
        },
      },
    ],
    metadata: {
      buchungId: input.buchungId,
      buchungsnummer: input.buchungsnummerLabel,
    },
    payment_intent_data: {
      metadata: {
        buchungId: input.buchungId,
        buchungsnummer: input.buchungsnummerLabel,
      },
      description: `Mord'Z'Nacht — ${input.eventName} (${input.buchungsnummerLabel})`,
    },
    success_url: `${siteConfig.url}/tickets/erfolgreich/${input.buchungId}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteConfig.url}/tickets/abgebrochen/${input.buchungId}`,
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 min
  })

  if (!session.url) {
    throw new Error('Stripe-Session ohne URL erhalten.')
  }
  return { id: session.id, url: session.url }
}

export type StripeGutscheinInput = {
  wert: number
  kaeuferName: string
  kaeuferEmail: string
  empfaengerName?: string
  empfaengerEmail?: string
  persoenlicheNachricht?: string
}

/**
 * Checkout-Session für einen Gutschein-Kauf.
 *
 * Anders als bei Tickets existiert der Gutschein noch NICHT in Airtable —
 * der Webhook-Handler legt ihn erst nach erfolgreicher Zahlung an. Alle
 * dafür nötigen Daten liegen bis dahin in `session.metadata`.
 *
 * Stripe-Metadata ist auf 500 Zeichen pro Wert / 50 Keys begrenzt, für
 * unseren Fall völlig ausreichend.
 */
export async function createGutscheinCheckoutSession(
  input: StripeGutscheinInput,
): Promise<{ id: string; url: string }> {
  const stripe = getStripe()
  const amount = Math.round(input.wert * 100)

  const metadata: Record<string, string> = {
    kind: 'gutschein',
    wert: String(input.wert),
    kaeuferName: input.kaeuferName.slice(0, 250),
    kaeuferEmail: input.kaeuferEmail.slice(0, 250),
  }
  if (input.empfaengerName) metadata.empfaengerName = input.empfaengerName.slice(0, 250)
  if (input.empfaengerEmail) metadata.empfaengerEmail = input.empfaengerEmail.slice(0, 250)
  if (input.persoenlicheNachricht) {
    metadata.persoenlicheNachricht = input.persoenlicheNachricht.slice(0, 480)
  }

  const description = input.empfaengerName
    ? `Gutschein für ${input.empfaengerName}`
    : 'Mord\u2019Z\u2019Nacht Gutschein'

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card', 'twint'],
    customer_email: input.kaeuferEmail,
    locale: 'de',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'chf',
          unit_amount: amount,
          product_data: {
            name: `Mord'Z'Nacht — Gutschein`,
            description,
          },
        },
      },
    ],
    metadata,
    payment_intent_data: {
      metadata,
      description: `Mord'Z'Nacht — Gutschein CHF ${input.wert.toFixed(2)}`,
    },
    success_url: `${siteConfig.url}/gutscheine/erfolgreich?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteConfig.url}/gutscheine/abgebrochen`,
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  })

  if (!session.url) {
    throw new Error('Stripe-Gutschein-Session ohne URL erhalten.')
  }
  return { id: session.id, url: session.url }
}
