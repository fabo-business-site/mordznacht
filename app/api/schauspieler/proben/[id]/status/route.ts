import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import { getProbeById, setProbeStatus } from '@/lib/airtable/proben'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  status: z.enum(['dabei', 'verhindert']),
})

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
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
    const probe = await getProbeById(params.id)
    if (!probe) {
      return NextResponse.json(
        { error: 'Probe nicht gefunden.' },
        { status: 404 },
      )
    }
    const bestaetigung = await setProbeStatus({
      probeId: params.id,
      schauspielerId: me.schauspieler.id,
      status: parsed.data.status,
    })
    return NextResponse.json({ ok: true, bestaetigung })
  } catch (err) {
    console.error('[schauspieler/proben/status] fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Speichern fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
