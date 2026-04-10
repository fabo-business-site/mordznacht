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
