import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { createSchauspieler } from '@/lib/airtable/schauspieler'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER]

const bodySchema = z.object({
  vorname: z.string().trim().min(2).max(100),
  nachname: z.string().trim().min(2).max(100),
  profilbildUrl: z
    .string()
    .url()
    .max(500)
    .nullable()
    .optional(),
  bio: z.string().max(2000).nullable().optional(),
  rollenBeschreibung: z.string().max(1000).nullable().optional(),
  telefon: z.string().max(50).nullable().optional(),
  notizen: z.string().max(1000).nullable().optional(),
  aktiv: z.boolean(),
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
    const person = await createSchauspieler(parsed.data)
    return NextResponse.json({ ok: true, person })
  } catch (err) {
    console.error('[admin/schauspieler] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Person konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
