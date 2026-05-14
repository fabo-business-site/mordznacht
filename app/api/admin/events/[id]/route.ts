import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  archiveEvent,
  getEventById,
  updateEvent,
} from '@/lib/airtable/events'

/**
 * PATCH /api/admin/events/[id]   — Event aktualisieren
 * DELETE /api/admin/events/[id]  — Event weich löschen (Status = Archiv)
 *
 * Nur super_admin oder admin_event. Kein Hart-Delete, weil Buchungen
 * und Tickets Referenzen halten könnten.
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

const patchSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  datum: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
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
  preisProPerson: z.number().int().min(0).max(5000).optional(),
  kontingentGesamt: z.number().int().min(0).max(2000).optional(),
  kontingentVerfuegbar: z.number().int().min(0).max(2000).optional(),
  mindestBelegung: z.number().int().min(0).max(2000).optional(),
  status: z.enum(STATUS_ENUM).optional(),
  schiffEvent: z.boolean().optional(),
  stornofristStunden: z.number().int().min(0).max(720).nullable().optional(),
  notizen: z.string().max(2000).nullable().optional(),
  restaurantId: z
    .string()
    .regex(/^rec[A-Za-z0-9]+$/, 'Ungültige Restaurant-ID.')
    .nullable()
    .optional(),
})

const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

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

  const existing = await getEventById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Event nicht gefunden.' },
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

  const data = parsed.data
  const kontGes = data.kontingentGesamt ?? existing.kontingentGesamt
  const kontFrei = data.kontingentVerfuegbar ?? existing.kontingentVerfuegbar
  const mindest = data.mindestBelegung ?? existing.mindestBelegung
  if (mindest > kontGes) {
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
  if (kontFrei > kontGes) {
    return NextResponse.json(
      {
        error:
          'Verfügbares Kontingent darf Gesamt-Kontingent nicht übersteigen.',
        fields: {
          kontingentVerfuegbar:
            'Darf Gesamt-Kontingent nicht übersteigen.',
        },
      },
      { status: 400 },
    )
  }

  try {
    const event = await updateEvent(params.id, data)
    return NextResponse.json({ ok: true, event })
  } catch (err) {
    console.error('[admin/events] updateEvent fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Event konnte nicht gespeichert werden.' },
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

  const existing = await getEventById(params.id)
  if (!existing) {
    return NextResponse.json(
      { error: 'Event nicht gefunden.' },
      { status: 404 },
    )
  }

  try {
    const event = await archiveEvent(params.id)
    return NextResponse.json({ ok: true, event })
  } catch (err) {
    console.error('[admin/events] archiveEvent fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Event konnte nicht archiviert werden.' },
      { status: 500 },
    )
  }
}
