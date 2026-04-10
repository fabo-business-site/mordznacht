import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  createReservation,
  decrementKontingent,
  getEventById,
  getSeiteninhalt,
  validateGutschein,
  setBuchungStatus,
} from '@/lib/airtable'
import { rateLimit, ipFromRequest } from '@/lib/utils/rateLimit'
import { isStripeConfigured } from '@/lib/stripe/client'
import { createStripeCheckoutSession } from '@/lib/stripe/checkout'
import { sendLlbInstruktionenForBuchung } from '@/lib/mail/send'

/**
 * POST /api/checkout/start
 *
 * Anfangs-Endpoint des Checkouts. Validiert Eingaben, prüft Kontingent
 * und Gutschein, dekrementiert Plätze und legt eine Reservation an.
 *
 * Antwort enthält Buchungs-ID und ZahlungsMethode — der Client wird damit
 * weiter in den Stripe-Checkout (Schritt 10) bzw. die LLB-Bestätigungsseite
 * (Schritt 11) geleitet. In Schritt 9 zeigen wir die Pending-Seite.
 */

const Schema = z.object({
  eventId: z.string().min(3),
  vorname: z.string().min(2).max(80),
  nachname: z.string().min(2).max(80),
  email: z.string().email(),
  telefon: z.string().min(5).max(50),
  anzahlTickets: z.number().int().min(1).max(50),
  anzahlStandard: z.number().int().min(0).max(50).optional(),
  anzahlVegetarisch: z.number().int().min(0).max(50).optional(),
  anzahlAllergie: z.number().int().min(0).max(50).optional(),
  allergieNotiz: z.string().max(2000).optional().or(z.literal('')),
  gutscheinCode: z.string().max(40).optional().or(z.literal('')),
  zahlungsmethode: z.enum(['stripe', 'llb']),
  newsletterAngemeldet: z.boolean().optional().default(false),
  agb: z.literal(true),
  website: z.string().max(0).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`checkout:${ip}`, 10, 60 * 60 * 1000)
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
    // Honeypot — wir tun so, als ob alles ok wäre
    return NextResponse.json({ ok: true, fakeId: 'spam' })
  }

  // Menü-Verteilung muss summieren
  const std = d.anzahlStandard ?? d.anzahlTickets
  const veg = d.anzahlVegetarisch ?? 0
  const alg = d.anzahlAllergie ?? 0
  if (std + veg + alg !== d.anzahlTickets) {
    return NextResponse.json(
      { error: 'Menü-Auswahl muss der Anzahl Tickets entsprechen.' },
      { status: 400 },
    )
  }

  // Event prüfen
  const event = await getEventById(d.eventId)
  if (!event) {
    return NextResponse.json({ error: 'Event nicht gefunden.' }, { status: 404 })
  }
  if (event.status !== 'Aktiv') {
    return NextResponse.json(
      { error: 'Dieses Event ist nicht buchbar.' },
      { status: 400 },
    )
  }
  if (event.kontingentVerfuegbar < d.anzahlTickets) {
    return NextResponse.json(
      {
        error: `Nur noch ${event.kontingentVerfuegbar} Plätze verfügbar.`,
      },
      { status: 409 },
    )
  }

  const gesamtpreis = Math.round(event.preisProPerson * d.anzahlTickets * 100) / 100

  // Optional Gutschein einlösen
  let gutscheinAbzug = 0
  let gutscheinCode: string | undefined
  if (d.gutscheinCode && d.gutscheinCode.trim().length > 0) {
    const g = await validateGutschein(d.gutscheinCode)
    if (!g.ok) {
      return NextResponse.json({ error: `Gutschein: ${g.reason}` }, { status: 400 })
    }
    gutscheinAbzug = Math.min(g.restwert, gesamtpreis)
    gutscheinCode = g.code
  }
  const endbetrag = Math.max(0, Math.round((gesamtpreis - gutscheinAbzug) * 100) / 100)

  // Kontingent dekrementieren — best-effort
  const dec = await decrementKontingent(d.eventId, d.anzahlTickets)
  if (!dec.ok) {
    return NextResponse.json(
      { error: `Nur noch ${dec.verbleibend} Plätze verfügbar.` },
      { status: 409 },
    )
  }

  try {
    const buchung = await createReservation({
      eventId: d.eventId,
      eventName: event.name,
      kundeEmail: d.email,
      anzahlTickets: d.anzahlTickets,
      gesamtpreis,
      gutscheinCode,
      gutscheinAbzug,
      endbetrag,
      zahlungsmethode: d.zahlungsmethode,
      anzahlStandard: std,
      anzahlVegetarisch: veg,
      anzahlAllergie: alg,
      allergieNotiz: d.allergieNotiz || undefined,
      notizen: `${d.vorname} ${d.nachname} | Tel: ${d.telefon}`,
      newsletterAngemeldet: d.newsletterAngemeldet,
    })

    // Stripe-Pfad: Hosted Checkout Session erstellen und URL zurückgeben.
    if (d.zahlungsmethode === 'stripe' && isStripeConfigured()) {
      try {
        const label =
          buchung.buchungsnummer != null
            ? `MZN-${new Date().getFullYear()}-${String(buchung.buchungsnummer).padStart(4, '0')}`
            : buchung.id
        const session = await createStripeCheckoutSession({
          buchungId: buchung.id,
          buchungsnummerLabel: label,
          eventName: event.name,
          endbetrag,
          email: d.email,
          anzahlTickets: d.anzahlTickets,
        })
        await setBuchungStatus(buchung.id, 'Reserviert', {
          StripeSessionID: session.id,
        }).catch((e) => {
          console.error('[checkout/start] Konnte StripeSessionID nicht speichern', e)
        })
        return NextResponse.json({
          ok: true,
          buchungId: buchung.id,
          buchungsnummer: buchung.buchungsnummer,
          zahlungsmethode: 'stripe',
          endbetrag,
          next: session.url,
          stripeSessionId: session.id,
        })
      } catch (error) {
        console.error('[checkout/start] Stripe-Session fehlgeschlagen', error)
        // Fallback: zeige Pending-Seite mit Hinweis statt Fehler.
        return NextResponse.json({
          ok: true,
          buchungId: buchung.id,
          buchungsnummer: buchung.buchungsnummer,
          zahlungsmethode: 'stripe',
          endbetrag,
          next: `/tickets/checkout/${buchung.id}`,
          stripeError: true,
        })
      }
    }

    // LLB-Pfad: Zahlungsanweisungen per Mail schicken (best effort).
    if (d.zahlungsmethode === 'llb') {
      try {
        const seiten = await getSeiteninhalt().catch(
          () => ({}) as Record<string, string>,
        )
        const iban = seiten['llb_iban'] ?? 'CH00 0000 0000 0000 0000 0'
        const kontoinhaber = seiten['llb_kontoinhaber'] ?? "Mord'Z'Nacht"
        await sendLlbInstruktionenForBuchung({
          buchungId: buchung.id,
          iban,
          kontoinhaber,
          buchungHint: buchung,
        })
      } catch (err) {
        console.error('[checkout/start] LLB-Mail fehlgeschlagen', err)
      }
    }

    // LLB-Pfad bzw. Stripe-Fallback: zeige Pending-/Bestätigungsseite.
    return NextResponse.json({
      ok: true,
      buchungId: buchung.id,
      buchungsnummer: buchung.buchungsnummer,
      zahlungsmethode: d.zahlungsmethode,
      endbetrag,
      next: `/tickets/checkout/${buchung.id}`,
    })
  } catch (error) {
    console.error('[checkout/start] Reservation fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Reservation konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }
}
