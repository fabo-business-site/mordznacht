import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  deleteProbe,
  getProbeById,
  updateProbe,
} from '@/lib/airtable/proben'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER]

const patchSchema = z.object({
  titel: z.string().trim().min(2).max(200).optional(),
  datum: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  uhrzeit: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  ort: z.string().max(200).nullable().optional(),
  notizen: z.string().max(2000).nullable().optional(),
  stueckIds: z.array(z.string().min(1)).max(1).optional(),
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
  const existing = await getProbeById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Probe nicht gefunden.' },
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
    const probe = await updateProbe(params.id, parsed.data)
    return NextResponse.json({ ok: true, probe })
  } catch (err) {
    console.error('[admin/proben] update fehlgeschlagen', err)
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
  const existing = await getProbeById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Probe nicht gefunden.' },
      { status: 404 },
    )
  }
  try {
    await deleteProbe(params.id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/proben] delete fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Löschen fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
