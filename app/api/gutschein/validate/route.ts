import { NextResponse } from 'next/server'
import { z } from 'zod'
import { validateGutschein } from '@/lib/airtable'
import { rateLimit, ipFromRequest } from '@/lib/utils/rateLimit'

/**
 * POST /api/gutschein/validate
 *
 * Body: { code: string }
 * Antwort:
 *   200 { ok: true, code, restwert }
 *   200 { ok: false, reason }   ← bewusst 200, damit der Client die Meldung
 *                                 sauber rendert ohne in einen Fehler-Branch
 *                                 zu fallen
 *   400 / 429 für Validation- / Rate-Limit-Fehler
 */

const Schema = z.object({
  code: z.string().min(2).max(40),
})

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`gutschein-validate:${ip}`, 30, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, reason: 'Zu viele Versuche. Bitte später erneut.' },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, reason: 'Ungültiger Body' }, { status: 400 })
  }
  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, reason: 'Bitte einen gültigen Code eingeben.' },
      { status: 400 },
    )
  }

  try {
    const result = await validateGutschein(parsed.data.code)
    if (!result.ok) {
      return NextResponse.json({ ok: false, reason: result.reason })
    }
    return NextResponse.json({
      ok: true,
      code: result.code,
      restwert: result.restwert,
    })
  } catch (error) {
    console.error('[gutschein/validate] Airtable-Fehler', error)
    return NextResponse.json(
      { ok: false, reason: 'Konnte Code nicht prüfen.' },
      { status: 500 },
    )
  }
}
