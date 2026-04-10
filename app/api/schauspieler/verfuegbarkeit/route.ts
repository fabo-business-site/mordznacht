import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import {
  getUmfrageById,
  upsertAntwort,
} from '@/lib/airtable/umfragen'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  umfrageId: z.string().min(3),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  verfuegbar: z.boolean(),
})

export async function POST(req: Request) {
  const me = await getMeinSchauspieler()
  if (me.kind !== 'ok') {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültige Eingabe.' },
      { status: 400 },
    )
  }

  try {
    const umfrage = await getUmfrageById(parsed.data.umfrageId)
    if (!umfrage) {
      return NextResponse.json(
        { error: 'Umfrage nicht gefunden.' },
        { status: 404 },
      )
    }
    if (umfrage.status !== 'offen') {
      return NextResponse.json(
        { error: 'Umfrage ist bereits geschlossen.' },
        { status: 409 },
      )
    }
    if (!umfrage.daten.includes(parsed.data.datum)) {
      return NextResponse.json(
        { error: 'Datum gehört nicht zu dieser Umfrage.' },
        { status: 400 },
      )
    }

    const antwort = await upsertAntwort({
      umfrageId: parsed.data.umfrageId,
      schauspielerId: me.schauspieler.id,
      datum: parsed.data.datum,
      verfuegbar: parsed.data.verfuegbar,
    })
    return NextResponse.json({ ok: true, antwort })
  } catch (err) {
    console.error('[schauspieler/verfuegbarkeit] upsert fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Speichern fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
