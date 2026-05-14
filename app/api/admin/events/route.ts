import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { createEvent } from '@/lib/airtable/events'

/**
 * POST /api/admin/events
 *
 * Legt einen neuen Event an. Nur super_admin oder admin_event.
 * Die UI-Validierung im EventForm ist bereits streng — diese Route
 * verifiziert das Schema nochmals serverseitig.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STATUS_ENUM = [
  'Aktiv',
  'Ausverkauft',
  'Gefaehrdet',
  'Abgesagt',
  'Archiv',
] as const

const bodySchema = z.object({
  name: z.string().trim().min(2, 'Name angeben.').max(200),
  datum: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum im Format YYYY-MM-DD.'),
  uhrzeit: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  einlass: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  preisProPerson: z.number().int().min(0).max(5000),
  kontingentGesamt: z.number().int().min(0).max(2000),
  kontingentVerfuegbar: z.number().int().min(0).max(2000),
  mindestBelegung: z.number().int().min(0).max(2000).optional(),
  status: z.enum(STATUS_ENUM),
  schiffEvent: z.boolean(),
  stornofristStunden: z.number().int().min(0).max(720).nullable().optional(),
  notizen: z.string().max(2000).nullable().optional(),
  restaurantId: z
    .string()
    .regex(/^rec[A-Za-z0-9]+$/, 'Ungültige Restaurant-ID.')
    .nullable()
    .optional(),
})

export async function POST(req: Request) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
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

  const data = parsed.data
  if (
    data.mindestBelegung !== undefined &&
    data.mindestBelegung > data.kontingentGesamt
  ) {
    return NextResponse.json(
      {
        error: 'Mindestbelegung darf Gesamt-Kontingent nicht übersteigen.',
        fields: {
          mindestBelegung: 'Darf Gesamt-Kontingent nicht übersteigen.',
        },
      },
      { status: 400 },
    )
  }
  if (data.kontingentVerfuegbar > data.kontingentGesamt) {
    return NextResponse.json(
      {
        error: 'Verfügbares Kontingent darf Gesamt-Kontingent nicht übersteigen.',
        fields: {
          kontingentVerfuegbar:
            'Darf Gesamt-Kontingent nicht übersteigen.',
        },
      },
      { status: 400 },
    )
  }

  try {
    const event = await createEvent(data)
    return NextResponse.json({ ok: true, event })
  } catch (err) {
    console.error('[admin/events] createEvent fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Event konnte nicht angelegt werden.' },
      { status: 500 },
    )
  }
}
