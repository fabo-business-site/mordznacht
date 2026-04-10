import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsCreateFaq } from '@/lib/airtable/cms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const bodySchema = z.object({
  frage: z.string().trim().min(2).max(500),
  antwort: z.string().trim().min(2).max(5000),
  reihenfolge: z.number().int().min(0).max(9999),
  aktiv: z.boolean(),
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
    return NextResponse.json(
      { error: 'Ungültige Eingaben.' },
      { status: 400 },
    )
  }
  try {
    const faq = await cmsCreateFaq(parsed.data)
    return NextResponse.json({ faq }, { status: 201 })
  } catch (err) {
    console.error('[cms/faq] create fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'FAQ konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
