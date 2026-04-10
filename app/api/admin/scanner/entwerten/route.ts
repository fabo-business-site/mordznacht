import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  entwerteTicket,
  getTicketById,
} from '@/lib/airtable/tickets'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const bodySchema = z.object({
  ticketId: z.string().trim().min(3).max(50),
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
      { ok: false, error: 'Ungültige Eingabe.' },
      { status: 400 },
    )
  }

  try {
    const existing = await getTicketById(parsed.data.ticketId)
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: 'Ticket nicht gefunden.' },
        { status: 404 },
      )
    }

    // Idempotenz: Wenn schon entwertet, geben wir den Zustand zurück —
    // kein Fehler, aber die UI kennzeichnet es als "bereits entwertet".
    if (existing.status === 'Entwertet') {
      return NextResponse.json({
        ok: true,
        alreadyEntwertet: true,
        ticket: {
          id: existing.id,
          ticketId: existing.ticketId,
          buchungsnummer: existing.buchungsnummer,
          vorname: existing.vorname,
          nachname: existing.nachname,
          menuoption: existing.menuoption,
          allergieNotiz: existing.allergieNotiz,
          status: existing.status,
          entwertetAm: existing.entwertetAm?.toISOString() ?? null,
        },
      })
    }

    if (existing.status === 'Storniert') {
      return NextResponse.json(
        { ok: false, error: 'Ticket ist storniert — kein Einlass.' },
        { status: 409 },
      )
    }

    const scannerUserId = session?.user?.id ?? null
    const updated = await entwerteTicket(parsed.data.ticketId, scannerUserId)

    return NextResponse.json({
      ok: true,
      ticket: {
        id: updated.id,
        ticketId: updated.ticketId,
        buchungsnummer: updated.buchungsnummer,
        vorname: updated.vorname,
        nachname: updated.nachname,
        menuoption: updated.menuoption,
        allergieNotiz: updated.allergieNotiz,
        status: updated.status,
        entwertetAm: updated.entwertetAm?.toISOString() ?? null,
      },
    })
  } catch (err) {
    console.error('[admin/scanner] entwerten fehlgeschlagen', err)
    return NextResponse.json(
      { ok: false, error: 'Entwertung fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
