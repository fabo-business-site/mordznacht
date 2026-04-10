import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getUmfrageById,
  schliesseUmfrage,
} from '@/lib/airtable/umfragen'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER]

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, ADMIN_ROLES)) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }
  const existing = await getUmfrageById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Umfrage nicht gefunden.' },
      { status: 404 },
    )
  }
  if (existing.status === 'geschlossen') {
    return NextResponse.json({ ok: true, umfrage: existing, alreadyClosed: true })
  }
  try {
    const umfrage = await schliesseUmfrage(params.id)
    return NextResponse.json({ ok: true, umfrage })
  } catch (err) {
    console.error('[admin/umfragen] schliessen fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Schliessen fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
