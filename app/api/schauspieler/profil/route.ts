import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import { updateSchauspieler } from '@/lib/airtable/schauspieler'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const urlSchema = z
  .string()
  .trim()
  .max(500)
  .regex(/^https?:\/\/.+/i, 'Muss mit http:// oder https:// beginnen.')

const patchSchema = z.object({
  profilbildUrl: z.union([urlSchema, z.null()]).optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  rollenBeschreibung: z.string().trim().max(200).nullable().optional(),
  telefon: z.string().trim().max(40).nullable().optional(),
})

export async function PATCH(req: Request) {
  const me = await getMeinSchauspieler()
  if (me.kind !== 'ok') {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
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
    const updated = await updateSchauspieler(me.schauspieler.id, {
      profilbildUrl: parsed.data.profilbildUrl ?? null,
      bio: parsed.data.bio ?? null,
      rollenBeschreibung: parsed.data.rollenBeschreibung ?? null,
      telefon: parsed.data.telefon ?? null,
    })
    return NextResponse.json({ ok: true, schauspieler: updated })
  } catch (err) {
    console.error('[schauspieler/profil] update fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Speichern fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
