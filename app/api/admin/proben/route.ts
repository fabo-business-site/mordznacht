import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { createProbe } from '@/lib/airtable/proben'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER]

const bodySchema = z.object({
  titel: z.string().trim().min(2).max(200),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  uhrzeit: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  ort: z.string().max(200).nullable().optional(),
  notizen: z.string().max(2000).nullable().optional(),
  stueckIds: z.array(z.string().min(1)).max(1).optional(),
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
    const probe = await createProbe(parsed.data)
    return NextResponse.json({ ok: true, probe })
  } catch (err) {
    console.error('[admin/proben] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Probe konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
