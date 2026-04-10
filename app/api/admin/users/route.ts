import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES, type Role } from '@/lib/auth/roles'
import { createAdminUser } from '@/lib/airtable/users'
import { hashPassword } from '@/lib/auth/password'
import { AirtableError } from '@/lib/airtable/client'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ROLE_VALUES: Role[] = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN_EVENT,
  ROLES.ADMIN_FINANZEN,
  ROLES.ADMIN_SCHAUSPIELER,
  ROLES.SCHAUSPIELER,
  ROLES.KUNDE,
]

const bodySchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: 'Gültige Email erforderlich.' }),
  vorname: z.string().trim().max(100).optional().default(''),
  nachname: z.string().trim().max(100).optional().default(''),
  password: z
    .string()
    .min(8, { message: 'Mindestens 8 Zeichen.' })
    .max(200),
  rollen: z
    .array(z.enum(ROLE_VALUES as [Role, ...Role[]]))
    .min(1, { message: 'Mindestens eine Rolle.' }),
})

export async function POST(req: Request) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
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

  const { email, vorname, nachname, password, rollen } = parsed.data
  const name = [vorname, nachname].filter(Boolean).join(' ').trim()

  try {
    const passwordHash = await hashPassword(password)
    const user = await createAdminUser({
      email,
      name,
      vorname: vorname || undefined,
      nachname: nachname || undefined,
      rollen,
      passwordHash,
    })
    return NextResponse.json({ user: { id: user.id } }, { status: 201 })
  } catch (err) {
    if (err instanceof AirtableError && err.status === 409) {
      return NextResponse.json(
        {
          error: 'Diese Email ist bereits registriert.',
          fields: { email: 'Bereits vergeben.' },
        },
        { status: 409 },
      )
    }
    console.error('[admin/users] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'User konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
