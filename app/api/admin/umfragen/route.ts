import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { createUmfrage } from '@/lib/airtable/umfragen'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER]

const bodySchema = z.object({
  titel: z.string().trim().min(3).max(200),
  daten: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .min(1, 'Mindestens ein Datum angeben.')
    .max(60),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
})

export async function POST(req: Request) {
  const session = await auth()
  if (!hasRole(session, ADMIN_ROLES)) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }
  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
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
    const umfrage = await createUmfrage({
      titel: parsed.data.titel,
      daten: parsed.data.daten,
      deadline: parsed.data.deadline ?? null,
    })
    return NextResponse.json({ ok: true, umfrage })
  } catch (err) {
    console.error('[admin/umfragen] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Umfrage konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
