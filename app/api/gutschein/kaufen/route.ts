import { NextResponse } from 'next/server'
import { z } from 'zod'
import { rateLimit, ipFromRequest } from '@/lib/utils/rateLimit'
import { isStripeConfigured } from '@/lib/stripe/client'
import { createGutscheinCheckoutSession } from '@/lib/stripe/checkout'

/**
 * POST /api/gutschein/kaufen
 *
 * Startet den Stripe-Checkout für einen Gutschein-Kauf. Der Gutschein
 * selbst wird erst nach erfolgreicher Zahlung im Webhook angelegt —
 * bis dahin leben alle Daten in Stripe-Metadata.
 *
 * Die Beträge sind auf gängige Stufen begrenzt (50/80/100/150/200/250 CHF)
 * + Freibetrag 30–1000 CHF, damit Betragsmanipulation per Hand nicht
 * sofort ungewöhnliche Werte erzeugt.
 */

const Schema = z.object({
  wert: z.number().int().min(30).max(1000),
  kaeuferVorname: z.string().min(2).max(80),
  kaeuferNachname: z.string().min(2).max(80),
  kaeuferEmail: z.string().email(),
  empfaengerName: z.string().max(120).optional().or(z.literal('')),
  empfaengerEmail: z.string().email().optional().or(z.literal('')),
  persoenlicheNachricht: z.string().max(500).optional().or(z.literal('')),
  agb: z.literal(true),
  website: z.string().max(0).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`gutschein-kaufen:${ip}`, 10, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Zu viele Anfragen. Bitte später erneut.' },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültiger Body' }, { status: 400 })
  }

  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string' && !fields[key]) fields[key] = issue.message
    }
    return NextResponse.json(
      { error: 'Bitte Felder prüfen.', fields },
      { status: 400 },
    )
  }

  const d = parsed.data
  if (d.website && d.website.length > 0) {
    return NextResponse.json({ ok: true })
  }

  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error:
          'Der Gutschein-Kauf ist aktuell nicht verfügbar — bitte kontaktiere uns direkt unter tickets@mordznacht.com.',
      },
      { status: 503 },
    )
  }

  const kaeuferName = `${d.kaeuferVorname} ${d.kaeuferNachname}`.trim()

  try {
    const session = await createGutscheinCheckoutSession({
      wert: d.wert,
      kaeuferName,
      kaeuferEmail: d.kaeuferEmail,
      empfaengerName: d.empfaengerName || undefined,
      empfaengerEmail: d.empfaengerEmail || undefined,
      persoenlicheNachricht: d.persoenlicheNachricht || undefined,
    })
    return NextResponse.json({
      ok: true,
      next: session.url,
      stripeSessionId: session.id,
    })
  } catch (error) {
    console.error('[gutschein/kaufen] Stripe-Session fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Zahlung konnte nicht gestartet werden.' },
      { status: 500 },
    )
  }
}
