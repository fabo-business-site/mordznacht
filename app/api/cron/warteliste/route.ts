/**
 * Cron-Endpoint — Warteliste-Check.
 *
 * Läuft alle 15 Minuten über Vercel Cron (konfiguriert in vercel.json).
 * Zwei Aufgaben:
 *   1. Abgelaufene Benachrichtigungen auf "abgelaufen" setzen
 *   2. Nächsten Wartenden benachrichtigen wenn Plätze frei sind
 *
 * Authentifizierung:
 *   Vercel Cron setzt automatisch den Header `Authorization: Bearer
 *   $CRON_SECRET`. Manueller Aufruf mit demselben Secret wird akzeptiert.
 *
 * Query-Params:
 *   ?dryRun=1   → keine Mails/Updates, berichtet nur
 */

import { NextResponse } from 'next/server'
import { runWartelisteCheck } from '@/lib/mail/warteliste-notify'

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

  try {
    const summary = await runWartelisteCheck({ dryRun })
    console.info('[cron/warteliste]', {
      dryRun,
      checkedEvents: summary.checkedEvents,
      expiredEntries: summary.expiredEntries,
      notifiedEntries: summary.notifiedEntries,
      mailsSent: summary.mailsSent,
      mailsFailed: summary.mailsFailed,
    })
    return NextResponse.json({ ok: true, dryRun, summary })
  } catch (err) {
    console.error('[cron/warteliste] Fehler', err)
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unbekannt',
      },
      { status: 500 },
    )
  }
}
