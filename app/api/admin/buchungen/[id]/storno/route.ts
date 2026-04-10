import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getBuchungById, stornoBuchung } from '@/lib/airtable/buchungen'

/**
 * POST /api/admin/buchungen/[id]/storno
 *
 * Storniert eine Buchung (Status=Storniert, StorniertAm=now, Notiz angehängt).
 * Das Event-Kontingent wird NICHT automatisch zurückgesetzt — bewusste
 * Entscheidung: der Admin soll Ersatz-Gäste manuell einplanen können.
 *
 * Nur super_admin oder admin_finanzen. Idempotent: bereits stornierte
 * Buchungen werden unverändert zurückgegeben.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  grund: z.string().trim().max(500).optional(),
})

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN])) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültiger Request-Body.' },
      { status: 400 },
    )
  }

  const buchung = await getBuchungById(params.id)
  if (!buchung) {
    return NextResponse.json(
      { error: 'Buchung nicht gefunden.' },
      { status: 404 },
    )
  }
  if (buchung.status === 'Storniert') {
    return NextResponse.json({ ok: true, buchung, alreadyCancelled: true })
  }

  try {
    const updated = await stornoBuchung(params.id, parsed.data.grund)
    return NextResponse.json({ ok: true, buchung: updated })
  } catch (err) {
    console.error('[admin/storno] fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Stornierung fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
