import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsUpsertSeiteninhalt } from '@/lib/airtable/cms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

const keyRegex = /^[a-z0-9_]+$/

const bodySchema = z.object({
  values: z.record(z.string(), z.string().max(10000)),
})

export async function PATCH(req: Request) {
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
  const entries = Object.entries(parsed.data.values)
  for (const [key] of entries) {
    if (!keyRegex.test(key) || key.length > 100) {
      return NextResponse.json(
        {
          error: `Ungültiger Key „${key}" — nur Kleinbuchstaben, Zahlen, Unterstrich.`,
        },
        { status: 400 },
      )
    }
  }
  try {
    for (const [key, value] of entries) {
      await cmsUpsertSeiteninhalt(key, value)
    }
    return NextResponse.json({ ok: true, count: entries.length })
  } catch (err) {
    console.error('[cms/seiteninhalt] patch fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Seiteninhalt konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }
}
