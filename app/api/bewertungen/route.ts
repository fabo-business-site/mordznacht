import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createBewertung } from '@/lib/airtable'
import { rateLimit, ipFromRequest } from '@/lib/utils/rateLimit'

/**
 * POST /api/bewertungen — Gästebewertung entgegennehmen.
 * Geht als Status "neu" rein und muss im Admin-Bereich moderiert werden.
 */

const Schema = z.object({
  eventId: z.string().optional(),
  buchungId: z.string().optional(),
  quelle: z.enum(['qr_code', 'mail', 'dashboard']).default('qr_code'),
  sterneShow: z.number().int().min(1).max(5),
  sterneEssen: z.number().int().min(1).max(5),
  sterneService: z.number().int().min(1).max(5),
  sterneGesamt: z.number().int().min(1).max(5),
  kommentar: z.string().max(2000).optional().or(z.literal('')),
  weiterempfehlung: z
    .enum(['ja_definitiv', 'eher_ja', 'eher_nein', 'nein'])
    .optional(),
  oeffentlicherName: z.string().max(80).optional().or(z.literal('')),
  datenschutz: z.literal(true),
  website: z.string().max(0).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`bewertung:${ip}`, 5, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Zu viele Anfragen. Bitte später erneut versuchen.' },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültiger Body' }, { status: 400 })
  }

  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string' && !fields[key]) fields[key] = issue.message
    }
    return NextResponse.json(
      { error: 'Bitte Felder prüfen.', fields },
      { status: 400 },
    )
  }

  const d = parsed.data
  if (d.website && d.website.length > 0) {
    return NextResponse.json({ ok: true })
  }

  try {
    await createBewertung({
      eventId: d.eventId,
      buchungId: d.buchungId,
      quelle: d.quelle,
      sterneShow: d.sterneShow,
      sterneEssen: d.sterneEssen,
      sterneService: d.sterneService,
      sterneGesamt: d.sterneGesamt,
      kommentar: d.kommentar || undefined,
      weiterempfehlung: d.weiterempfehlung,
      oeffentlicherName: d.oeffentlicherName || undefined,
      ip,
    })
  } catch (error) {
    console.error('[bewertungen] Airtable-Insert fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Bewertung konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true })
}
