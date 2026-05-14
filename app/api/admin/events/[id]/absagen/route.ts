/**
 * POST /api/admin/events/[id]/absagen
 *
 * Sagt einen Event komplett ab — siehe ZUSATZ_KAPAZITAET_WARTELISTE.md.
 *
 * Ablauf:
 *   1. Authcheck (super_admin oder admin_event)
 *   2. Event laden, Status-Wechsel auf "Abgesagt"
 *   3. Alle nicht bereits stornierten Buchungen → Status "Storniert"
 *      mit Notiz "[Event abgesagt] <grund>"
 *   4. Pro Buchung Mail "Event abgesagt" versenden — KEINE Gebühren,
 *      volle Rückerstattung. Stripe-Refund ist *nicht* automatisch:
 *      Admin macht den Refund im Stripe-Dashboard, LLB sowieso manuell.
 *   5. Response: { ok, storniert, benachrichtigt }
 */

import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getBuchungenByEvent,
  getEventById,
  parseKundenName,
  setEventAbgesagt,
  stornoBuchung,
} from '@/lib/airtable'
import { sendEventAbsage } from '@/lib/mail/send'
import { formatZahlungsreferenz } from '@/lib/llb/client'
import { absoluteUrl } from '@/lib/seo/siteConfig'
import { formatDatum } from '@/lib/utils/date'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const Body = z.object({
  grund: z.string().trim().min(10).max(500),
})

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    return NextResponse.json({ error: 'Keine Berechtigung.' }, { status: 403 })
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Bitte gib einen Grund mit mindestens 10 Zeichen an.' },
      { status: 400 },
    )
  }
  const grund = parsed.data.grund

  const event = await getEventById(params.id)
  if (!event) {
    return NextResponse.json({ error: 'Event nicht gefunden.' }, { status: 404 })
  }
  if (event.status === 'Abgesagt' || event.status === 'Archiv') {
    return NextResponse.json(
      { error: `Event ist bereits "${event.status}".` },
      { status: 409 },
    )
  }

  const buchungen = await getBuchungenByEvent(event.id)
  // Storniert + Abgelaufen sind bereits "off the table".
  const aktive = buchungen.filter(
    (b) => b.status !== 'Storniert' && b.status !== 'Abgelaufen',
  )

  let storniert = 0
  let benachrichtigt = 0
  let fehlerAnzahl = 0

  for (const b of aktive) {
    try {
      await stornoBuchung(b.id, `Event abgesagt — ${grund}`)
      storniert++
    } catch (err) {
      console.error('[events/absagen] storno fehlgeschlagen', b.id, err)
      fehlerAnzahl++
      continue
    }

    if (!b.kundeEmail) continue
    const { vorname } = parseKundenName(b.notizen, b.kundeEmail)
    const label = formatZahlungsreferenz(b.buchungsnummer) ?? b.id
    const mail = await sendEventAbsage({
      to: b.kundeEmail,
      data: {
        vorname,
        eventName: b.eventName ?? event.name,
        eventDatum: formatDatum(event.datum),
        eventUhrzeit: event.uhrzeit,
        buchungsnummerLabel: label,
        anzahlTickets: b.anzahlTickets,
        endbetrag: b.endbetrag,
        zahlungsmethode: b.zahlungsmethode,
        grund,
        alternativeUrl: absoluteUrl('/tickets'),
      },
    })
    if (mail.sent) benachrichtigt++
  }

  // Erst nach den Stornierungen den Event-Status setzen, damit wir bei einem
  // Fehler im Schleifen-Loop nicht halb-abgesagt dastehen.
  try {
    await setEventAbgesagt(event.id)
  } catch (err) {
    console.error('[events/absagen] setEventAbgesagt fehlgeschlagen', err)
    return NextResponse.json(
      {
        ok: false,
        error:
          'Buchungen wurden storniert, aber der Event-Status konnte nicht gesetzt werden. Bitte in Airtable manuell auf "Abgesagt" stellen.',
        storniert,
        benachrichtigt,
        fehlerAnzahl,
      },
      { status: 500 },
    )
  }

  console.info('[events/absagen]', {
    eventId: event.id,
    eventName: event.name,
    storniert,
    benachrichtigt,
    fehlerAnzahl,
  })

  return NextResponse.json({
    ok: true,
    storniert,
    benachrichtigt,
    fehlerAnzahl,
  })
}
