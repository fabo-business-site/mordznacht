/**
 * Cron-Endpoint — Reservierungs-Ablauf.
 *
 * Läuft alle 5 Minuten über Vercel Cron (konfiguriert in vercel.json).
 * Findet nicht-bezahlte Reservierungen deren Ablauf-Zeit überschritten
 * ist, setzt sie auf "Abgelaufen" und gibt das Kontingent wieder frei.
 *
 * Authentifizierung:
 *   Vercel Cron setzt automatisch den Header `Authorization: Bearer
 *   $CRON_SECRET`. Manueller Aufruf mit demselben Secret wird akzeptiert.
 *
 * Query-Params:
 *   ?dryRun=1   → keine Updates, berichtet nur
 */

import { NextResponse } from 'next/server'
import { runReservationExpiry } from '@/lib/mail/reservation-expiry'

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
    const summary = await runReservationExpiry({ dryRun })
    console.info('[cron/reservation-expiry]', {
      dryRun,
      checkedReservations: summary.checkedReservations,
      expiredReservations: summary.expiredReservations,
      restoredKontingent: summary.restoredKontingent,
      errors: summary.errors,
    })
    return NextResponse.json({ ok: true, dryRun, summary })
  } catch (err) {
    console.error('[cron/reservation-expiry] Fehler', err)
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unbekannt',
      },
      { status: 500 },
    )
  }
}
