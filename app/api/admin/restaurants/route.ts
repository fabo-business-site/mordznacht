import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { createRestaurant } from '@/lib/airtable/restaurants'

/**
 * POST /api/admin/restaurants — neues Restaurant anlegen.
 *
 * Zugriff: super_admin oder admin_event (Events + Restaurants sind inhaltlich
 * gekoppelt).
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const bodySchema = z.object({
  name: z.string().trim().min(2, 'Name angeben.').max(200),
  logoUrl: z.string().url().max(500).nullable().optional(),
  adresse: z.string().max(200).nullable().optional(),
  plz: z.string().max(20).nullable().optional(),
  ort: z.string().max(100).nullable().optional(),
  website: z
    .string()
    .url('Muss eine gültige URL sein.')
    .max(500)
    .nullable()
    .optional(),
  telefon: z.string().max(50).nullable().optional(),
  beschreibung: z.string().max(4000).nullable().optional(),
  fotos: z.array(z.string().url().max(500)).max(20).optional(),
  aktiv: z.boolean().optional(),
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
    const restaurant = await createRestaurant({
      aktiv: true,
      ...parsed.data,
    })
    return NextResponse.json({ ok: true, restaurant })
  } catch (err) {
    console.error('[admin/restaurants] createRestaurant fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Restaurant konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
