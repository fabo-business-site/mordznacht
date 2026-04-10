/**
 * Cron-Endpoint — Event-Reminders.
 *
 * Läuft täglich über Vercel Cron (konfiguriert in vercel.json). Sendet
 * Reminder-Mails an Kunden, deren Event in 3 Tagen oder heute stattfindet.
 *
 * Authentifizierung:
 *   Vercel Cron setzt automatisch den Header `Authorization: Bearer
 *   $CRON_SECRET` (aus der Vercel-Projekt-Env). Wir akzeptieren sowohl
 *   diesen als auch einen manuellen Aufruf mit demselben Secret —
 *   praktisch für Admin-Test-Triggers.
 *
 * Query-Params:
 *   ?dryRun=1   → sendet keine Mails, berichtet nur, was gesendet würde
 *   ?offsets=3,1,0 → override Offsets (default: 3,0)
 */

import { NextResponse } from 'next/server'
import { runEventReminders } from '@/lib/mail/reminders'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Reminder-Run kann je nach Airtable-Antwortzeit mehrere Sekunden dauern
export const maxDuration = 60

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    // Kein Secret gesetzt → in Dev/Preview erlauben, in Prod blockieren.
    return process.env.NODE_ENV !== 'production'
  }
  const header = req.headers.get('authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1] === secret : false
}

function parseOffsets(raw: string | null): number[] | undefined {
  if (!raw) return undefined
  const parts = raw
    .split(',')
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 30)
  return parts.length > 0 ? parts : undefined
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(req.url)
  const dryRun = url.searchParams.get('dryRun') === '1'
  const offsets = parseOffsets(url.searchParams.get('offsets'))

  try {
    const summary = await runEventReminders({ dryRun, offsets })
    console.info('[cron/reminders]', {
      dryRun,
      offsets: offsets ?? '[3,0]',
      ...summary,
      // details gekürzt fürs Log
      details: `${summary.details.length} Einträge`,
    })
    return NextResponse.json({ ok: true, dryRun, summary })
  } catch (err) {
    console.error('[cron/reminders] Fehler', err)
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unbekannt',
      },
      { status: 500 },
    )
  }
}
