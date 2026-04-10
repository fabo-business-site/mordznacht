import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe, isStripeConfigured } from '@/lib/stripe/client'
import {
  setBuchungStatus,
  getBuchungById,
  markGutscheinEingeloest,
  validateGutschein,
} from '@/lib/airtable'
import { fulfillBuchung } from '@/lib/tickets/fulfill'
import { fulfillGutscheinFromSession } from '@/lib/gutscheine/fulfill'
import { sendBuchungsbestaetigungForBuchung } from '@/lib/mail/send'

/**
 * POST /api/webhooks/stripe
 *
 * Verifiziert Stripes Signatur und reagiert auf checkout.session.completed:
 * setzt die Airtable-Buchung auf "Bezahlt" und löst optional einen
 * Gutschein ein. PDF-/Ticket-Generierung folgt in Schritt 12, der
 * Mailversand in Schritt 13 — der Webhook bleibt deshalb idempotent
 * und schmal.
 *
 * Wichtig: Next.js darf den Body NICHT vorab parsen, sonst stimmt die
 * Signatur nicht. Wir lesen ihn deshalb manuell als Text.
 */

export const runtime = 'nodejs'
// Body unverändert empfangen (kein JSON-Parsing durch das Framework).
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: 'Stripe nicht konfiguriert.' },
      { status: 503 },
    )
  }

  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    console.error('[webhooks/stripe] STRIPE_WEBHOOK_SECRET fehlt')
    return NextResponse.json(
      { error: 'Webhook-Secret fehlt.' },
      { status: 503 },
    )
  }

  const sig = req.headers.get('stripe-signature')
  if (!sig) {
    return NextResponse.json(
      { error: 'Stripe-Signatur fehlt.' },
      { status: 400 },
    )
  }

  const stripe = getStripe()
  let event: Stripe.Event
  try {
    const raw = await req.text()
    event = stripe.webhooks.constructEvent(raw, sig, secret)
  } catch (err) {
    console.error('[webhooks/stripe] Signatur-Verifikation fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Ungültige Signatur.' },
      { status: 400 },
    )
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session

        // Gutschein-Kauf läuft über eine eigene Session mit kind=gutschein.
        if (session.metadata?.kind === 'gutschein') {
          try {
            await fulfillGutscheinFromSession(session)
          } catch (err) {
            console.error(
              '[webhooks/stripe] fulfillGutschein fehlgeschlagen',
              session.id,
              err,
            )
          }
          break
        }

        const buchungId = session.metadata?.buchungId
        if (!buchungId) {
          console.warn('[webhooks/stripe] checkout.session.completed ohne buchungId')
          break
        }
        const buchung = await getBuchungById(buchungId)
        if (!buchung) {
          console.error(
            '[webhooks/stripe] Buchung nicht gefunden:',
            buchungId,
          )
          break
        }
        if (buchung.status === 'Bezahlt') {
          // Idempotent — nichts zu tun.
          break
        }
        await setBuchungStatus(buchungId, 'Bezahlt', {
          BezahltAm: new Date().toISOString(),
          Zahlungsreferenz: session.payment_intent
            ? String(session.payment_intent)
            : session.id,
        })

        // Gutschein einlösen, falls einer mit der Buchung verknüpft war.
        if (buchung.gutscheinCode) {
          try {
            const g = await validateGutschein(buchung.gutscheinCode)
            if (g.ok) {
              const label =
                buchung.buchungsnummer != null
                  ? `MZN-${new Date().getFullYear()}-${String(buchung.buchungsnummer).padStart(4, '0')}`
                  : buchung.id
              await markGutscheinEingeloest(g.id, label)
            }
          } catch (err) {
            console.error('[webhooks/stripe] Gutschein-Einlösung fehlgeschlagen', err)
          }
        }

        // Schritt 12: Tickets-Records anlegen + PDF generieren + Cloudinary-Upload.
        // Schritt 13: Bestätigungsmail mit PDF-Anhang versenden.
        try {
          const result = await fulfillBuchung(buchungId)
          await sendBuchungsbestaetigungForBuchung({
            buchungId,
            pdfBuffer: result.pdfBuffer,
            pdfUrl: result.pdfUrl,
          })
        } catch (err) {
          console.error(
            '[webhooks/stripe] fulfillBuchung/mail fehlgeschlagen',
            buchungId,
            err,
          )
          // Wir geben trotzdem 200 zurück — der Webhook darf nicht
          // endlos retrien, nur weil der PDF-Build oder der Mailversand
          // klemmt. Der Finanzadmin sieht die Buchung als "Bezahlt" und
          // kann den Fulfillment später manuell erneut antriggern.
        }
        break
      }

      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session
        const buchungId = session.metadata?.buchungId
        if (buchungId) {
          await setBuchungStatus(buchungId, 'Abgelaufen').catch((e) =>
            console.error('[webhooks/stripe] expired update failed', e),
          )
          // TODO Schritt 12: Kontingent zurückbuchen.
        }
        break
      }

      default:
        // Andere Events ignorieren wir bewusst.
        break
    }
  } catch (error) {
    console.error('[webhooks/stripe] Verarbeitung fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Webhook-Verarbeitung fehlgeschlagen.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ received: true })
}
