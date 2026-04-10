import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  deaktivereSchauspieler,
  getSchauspielerById,
  updateSchauspieler,
} from '@/lib/airtable/schauspieler'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER]

const patchSchema = z.object({
  vorname: z.string().trim().min(2).max(100).optional(),
  nachname: z.string().trim().min(2).max(100).optional(),
  profilbildUrl: z.string().url().max(500).nullable().optional(),
  bio: z.string().max(2000).nullable().optional(),
  rollenBeschreibung: z.string().max(1000).nullable().optional(),
  telefon: z.string().max(50).nullable().optional(),
  notizen: z.string().max(1000).nullable().optional(),
  aktiv: z.boolean().optional(),
})

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, ADMIN_ROLES)) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }
  const existing = await getSchauspielerById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Person nicht gefunden.' },
      { status: 404 },
    )
  }
  const raw = await req.json().catch(() => ({}))
  const parsed = patchSchema.safeParse(raw)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string') fields[key] = issue.message
    }
    return NextResponse.json(
      { error: 'Ungültige Eingaben.', fields },
      { status: 400 },
    )
  }
  try {
    const person = await updateSchauspieler(params.id, parsed.data)
    return NextResponse.json({ ok: true, person })
  } catch (err) {
    console.error('[admin/schauspieler] update fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Speichern fehlgeschlagen.' },
      { status: 500 },
    )
  }
}

export async function DELETE(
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
  const existing = await getSchauspielerById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Person nicht gefunden.' },
      { status: 404 },
    )
  }
  try {
    const person = await deaktivereSchauspieler(params.id)
    return NextResponse.json({ ok: true, person })
  } catch (err) {
    console.error('[admin/schauspieler] deactivate fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Deaktivieren fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
