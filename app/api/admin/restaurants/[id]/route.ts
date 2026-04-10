import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  deleteRestaurant,
  getRestaurantById,
  updateRestaurant,
} from '@/lib/airtable/restaurants'

/**
 * PATCH /api/admin/restaurants/[id]   — Restaurant aktualisieren
 * DELETE /api/admin/restaurants/[id]  — Restaurant hart löschen
 *
 * Achtung: DELETE nur erlaubt, wenn keine Events auf das Restaurant zeigen.
 * Alternativ setzt der Admin Aktiv=false, dann wird es einfach nicht mehr
 * auf der Homepage angezeigt.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const patchSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  logoUrl: z.string().url().max(500).nullable().optional(),
  adresse: z.string().max(200).nullable().optional(),
  plz: z.string().max(20).nullable().optional(),
  ort: z.string().max(100).nullable().optional(),
  website: z.string().url().max(500).nullable().optional(),
  telefon: z.string().max(50).nullable().optional(),
  beschreibung: z.string().max(4000).nullable().optional(),
  fotos: z.array(z.string().url().max(500)).max(20).optional(),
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

  const existing = await getRestaurantById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Restaurant nicht gefunden.' },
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
    const restaurant = await updateRestaurant(params.id, parsed.data)
    return NextResponse.json({ ok: true, restaurant })
  } catch (err) {
    console.error('[admin/restaurants] updateRestaurant fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Restaurant konnte nicht gespeichert werden.' },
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

  const existing = await getRestaurantById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Restaurant nicht gefunden.' },
      { status: 404 },
    )
  }

  if (existing.eventIds.length > 0) {
    return NextResponse.json(
      {
        error:
          'Restaurant ist mit Events verknüpft. Bitte auf "inaktiv" setzen statt löschen.',
      },
      { status: 409 },
    )
  }

  try {
    await deleteRestaurant(params.id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/restaurants] deleteRestaurant fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Restaurant konnte nicht gelöscht werden.' },
      { status: 500 },
    )
  }
}
