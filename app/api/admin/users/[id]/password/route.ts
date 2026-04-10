import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getUserById } from '@/lib/airtable/users'
import { hashPassword } from '@/lib/auth/password'
import { updateOne } from '@/lib/airtable/client'
import { TABLES } from '@/lib/airtable/tables'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  password: z
    .string()
    .min(8, { message: 'Mindestens 8 Zeichen.' })
    .max(200),
})

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  const user = await getUserById(params.id)
  if (!user) {
    return NextResponse.json({ error: 'User nicht gefunden.' }, { status: 404 })
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return NextResponse.json(
      { error: first?.message ?? 'Ungültiges Passwort.' },
      { status: 400 },
    )
  }

  try {
    const passwordHash = await hashPassword(parsed.data.password)
    await updateOne(TABLES.Users, user.id, { Passwort_Hash: passwordHash })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/users/:id/password] reset fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Passwort-Reset fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
