import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsCreateStueck } from '@/lib/airtable/cms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const bodySchema = z.object({
  titel: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(slugRegex, {
      message: 'Nur Kleinbuchstaben, Zahlen und Bindestriche.',
    }),
  kurzbeschreibung: z.string().max(500).nullable().optional(),
  beschreibung: z.string().max(20000).nullable().optional(),
  bildUrl: z.string().url().max(1000).nullable().optional(),
  status: z.enum(['Aktiv', 'Archiv']),
  seoTitel: z.string().max(200).nullable().optional(),
  seoBeschreibung: z.string().max(500).nullable().optional(),
})

export async function POST(req: Request) {
  const session = await auth()
  if (!hasRole(session, CMS_ROLES)) {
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
    const stueck = await cmsCreateStueck(parsed.data)
    return NextResponse.json({ stueck }, { status: 201 })
  } catch (err) {
    console.error('[cms/stuecke] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Stück konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
