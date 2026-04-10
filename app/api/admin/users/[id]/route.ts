import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES, type Role } from '@/lib/auth/roles'
import {
  getUserById,
  updateUserRollen,
  updateUserAktiv,
} from '@/lib/airtable/users'
import {
  getAlleSchauspieler,
  updateSchauspieler,
} from '@/lib/airtable/schauspieler'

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

const patchSchema = z.object({
  rollen: z
    .array(z.enum(ROLE_VALUES as [Role, ...Role[]]))
    .min(1, { message: 'Mindestens eine Rolle.' }),
  aktiv: z.boolean(),
  linkedSchauspielerId: z.string().nullable(),
})

export async function PATCH(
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
  const parsed = patchSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültige Eingaben.' },
      { status: 400 },
    )
  }

  // Sicherheits-Check: Super-Admin darf sich nicht selbst deaktivieren
  // oder die eigene super_admin-Rolle entziehen.
  if (session?.user?.id === user.id) {
    if (!parsed.data.aktiv) {
      return NextResponse.json(
        { error: 'Du kannst dich nicht selbst deaktivieren.' },
        { status: 400 },
      )
    }
    if (!parsed.data.rollen.includes(ROLES.SUPER_ADMIN)) {
      return NextResponse.json(
        { error: 'Du kannst dir die Super-Admin-Rolle nicht entziehen.' },
        { status: 400 },
      )
    }
  }

  try {
    await updateUserRollen(user.id, parsed.data.rollen)
    await updateUserAktiv(user.id, parsed.data.aktiv)

    // Schauspieler-Verlinkung abgleichen
    const target = parsed.data.linkedSchauspielerId
    const ensemble = await getAlleSchauspieler()
    const currentLinked = ensemble.find((s) => s.userIds.includes(user.id))

    if (target) {
      // Ziel-Schauspieler gehört evtl. schon uns oder ist leer → akzeptiert
      const targetSchauspieler = ensemble.find((s) => s.id === target)
      if (!targetSchauspieler) {
        return NextResponse.json(
          { error: 'Schauspieler-Eintrag nicht gefunden.' },
          { status: 400 },
        )
      }
      const otherUserOwns =
        targetSchauspieler.userIds.length > 0 &&
        !targetSchauspieler.userIds.includes(user.id)
      if (otherUserOwns) {
        return NextResponse.json(
          { error: 'Dieser Schauspieler ist bereits einem anderen User zugeordnet.' },
          { status: 409 },
        )
      }
      // Alte Verknüpfung entfernen, falls anders
      if (currentLinked && currentLinked.id !== target) {
        await updateSchauspieler(currentLinked.id, {
          userIds: currentLinked.userIds.filter((u) => u !== user.id),
        })
      }
      if (!targetSchauspieler.userIds.includes(user.id)) {
        await updateSchauspieler(target, {
          userIds: [...targetSchauspieler.userIds, user.id],
        })
      }
    } else if (currentLinked) {
      // Ziel = null → bestehende Verknüpfung lösen
      await updateSchauspieler(currentLinked.id, {
        userIds: currentLinked.userIds.filter((u) => u !== user.id),
      })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/users/:id] patch fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'User konnte nicht aktualisiert werden.' },
      { status: 500 },
    )
  }
}
