import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsCreateNews } from '@/lib/airtable/cms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const bodySchema = z.object({
  titel: z.string().trim().min(2).max(300),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(300)
    .regex(slugRegex, {
      message: 'Nur Kleinbuchstaben, Zahlen und Bindestriche.',
    }),
  kurzbeschreibung: z.string().max(500).nullable().optional(),
  inhalt: z.string().min(1).max(50000),
  titelbildUrl: z.string().url().max(1000).nullable().optional(),
  kategorie: z.enum(['news', 'zeitungsartikel', 'pressemitteilung']),
  status: z.enum(['entwurf', 'publiziert']),
  publiziertAm: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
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
    const news = await cmsCreateNews(parsed.data)
    return NextResponse.json({ news }, { status: 201 })
  } catch (err) {
    console.error('[cms/news] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Artikel konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
