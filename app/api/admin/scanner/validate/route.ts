import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getTicketByQr } from '@/lib/airtable/tickets'
import { getBuchungById } from '@/lib/airtable/buchungen'
import { getEventById } from '@/lib/airtable/events'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const bodySchema = z.object({
  token: z.string().trim().min(4).max(200),
  expectedEventId: z.string().nullable().optional(),
})

export async function POST(req: Request) {
  const session = await auth()
  if (!hasRole(session, ALLOWED_ROLES)) {
    return NextResponse.json(
      { ok: false, error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }
  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Ungültiger Token.' },
      { status: 400 },
    )
  }

  try {
    const ticket = await getTicketByQr(parsed.data.token)
    if (!ticket) {
      return NextResponse.json(
        { ok: false, error: 'Ticket nicht gefunden.' },
        { status: 404 },
      )
    }

    // Buchung laden (für Status-Check + Event-Verlinkung)
    const buchung = ticket.buchungId
      ? await getBuchungById(ticket.buchungId)
      : null
    const eventRecord = buchung?.eventId
      ? await getEventById(buchung.eventId).catch(() => null)
      : null

    const warnings: string[] = []

    // Buchung muss bezahlt sein
    if (buchung && buchung.status !== 'Bezahlt') {
      warnings.push(
        `Buchungsstatus ist "${buchung.status}" — nicht "Bezahlt". Kasse prüfen.`,
      )
    }

    // Erwarteter Event?
    if (
      parsed.data.expectedEventId &&
      buchung?.eventId &&
      parsed.data.expectedEventId !== buchung.eventId
    ) {
      warnings.push(
        `Ticket gehört zu einem anderen Event (${eventRecord?.name ?? buchung.eventId}).`,
      )
    }

    return NextResponse.json({
      ok: true,
      ticket: {
        id: ticket.id,
        ticketId: ticket.ticketId,
        buchungsnummer: ticket.buchungsnummer,
        vorname: ticket.vorname,
        nachname: ticket.nachname,
        menuoption: ticket.menuoption,
        allergieNotiz: ticket.allergieNotiz,
        status: ticket.status,
        entwertetAm: ticket.entwertetAm?.toISOString() ?? null,
      },
      buchung: buchung
        ? { id: buchung.id, status: buchung.status }
        : null,
      event: eventRecord
        ? { id: eventRecord.id, name: eventRecord.name }
        : null,
      warnings,
    })
  } catch (err) {
    console.error('[admin/scanner] validate fehlgeschlagen', err)
    return NextResponse.json(
      { ok: false, error: 'Ticket-Prüfung fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
