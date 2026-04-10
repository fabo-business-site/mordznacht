import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsDeleteFaq, cmsUpdateFaq } from '@/lib/airtable/cms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const patchSchema = z.object({
  frage: z.string().trim().min(2).max(500),
  antwort: z.string().trim().min(2).max(5000),
  reihenfolge: z.number().int().min(0).max(9999),
  aktiv: z.boolean(),
})

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, CMS_ROLES)) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }
  const raw = await req.json().catch(() => ({}))
  const parsed = patchSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültige Eingaben.' },
      { status: 400 },
    )
  }
  try {
    const faq = await cmsUpdateFaq(params.id, parsed.data)
    return NextResponse.json({ faq })
  } catch (err) {
    console.error('[cms/faq/:id] update fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'FAQ konnte nicht aktualisiert werden.' },
      { status: 500 },
    )
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  if (!hasRole(session, CMS_ROLES)) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }
  try {
    await cmsDeleteFaq(params.id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[cms/faq/:id] delete fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'FAQ konnte nicht gelöscht werden.' },
      { status: 500 },
    )
  }
}
