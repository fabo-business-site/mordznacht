/**
 * Cron-Endpoint — Mindestbelegung-Check.
 *
 * Läuft täglich über Vercel Cron (konfiguriert in vercel.json). Prüft ob
 * Events unter der Mindestbelegung liegen und sendet Admin-Warnungen.
 *
 * Authentifizierung:
 *   Vercel Cron setzt automatisch den Header `Authorization: Bearer
 *   $CRON_SECRET`. Manueller Aufruf mit demselben Secret wird akzeptiert.
 *
 * Query-Params:
 *   ?dryRun=1         → sendet keine Mails, berichtet nur
 *   ?schwelle=60      → override Schwelle in Prozent (default: 50)
 */

import { NextResponse } from 'next/server'
import { runMindestbelegungCheck } from '@/lib/mail/mindestbelegung'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return process.env.NODE_ENV !== 'production'
  }
  const header = req.headers.get('authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1] === secret : false
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(req.url)
  const dryRun = url.searchParams.get('dryRun') === '1'
  const schwelleRaw = url.searchParams.get('schwelle')
  const schwelleProzent = schwelleRaw
    ? Number.parseInt(schwelleRaw, 10)
    : undefined

  try {
    const summary = await runMindestbelegungCheck({
      dryRun,
      schwelleProzent:
        schwelleProzent && Number.isFinite(schwelleProzent)
          ? schwelleProzent
          : undefined,
    })
    console.info('[cron/mindestbelegung]', {
      dryRun,
      schwelleProzent: schwelleProzent ?? 50,
      checkedEvents: summary.checkedEvents,
      warnedEvents: summary.warnedEvents,
      mailsSent: summary.mailsSent,
      mailsFailed: summary.mailsFailed,
    })
    return NextResponse.json({ ok: true, dryRun, summary })
  } catch (err) {
    console.error('[cron/mindestbelegung] Fehler', err)
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unbekannt',
      },
      { status: 500 },
    )
  }
}
