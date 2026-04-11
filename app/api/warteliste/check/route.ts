/**
 * POST /api/warteliste/check
 *
 * Aus ZUSATZ_KAPAZITAET_WARTELISTE.md.
 *
 * Wird vom n8n-Workflow "MZN - Warteliste Check" aufgerufen, sobald eine
 * Buchung storniert / umgebucht wird oder zusätzlich Kapazität dazukommt.
 * Holt den ältesten wartenden Eintrag (FIFO), markiert ihn als
 * "benachrichtigt" und schickt ihm eine Mail mit direktem Buchungs-Link.
 *
 * Authentifizierung: Bearer-Token via N8N_WEBHOOK_SECRET (fällt zurück auf
 * CRON_SECRET, damit wir für beide automatisierten Aufrufer nur ein
 * einziges Secret brauchen, falls erwünscht).
 *
 * Body (optional):
 *   {
 *     eventId: string        // wenn gesetzt: nur diesen Event prüfen
 *     dryRun?: boolean       // keine Mail, kein Statuswechsel
 *   }
 */

import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  getEinstellungen,
  getEventById,
  getKommendeEvents,
  getNaechsterWartender,
  getNumber,
  setWartelistenStatus,
} from '@/lib/airtable'
import { sendWartelistePlatzFrei } from '@/lib/mail/send'
import { absoluteUrl } from '@/lib/seo/siteConfig'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function isAuthorized(req: Request): boolean {
  const secret =
    process.env.N8N_WEBHOOK_SECRET ?? process.env.CRON_SECRET ?? ''
  if (!secret) {
    // Kein Secret gesetzt → nur in Dev/Preview erlauben, in Prod blockieren.
    return process.env.NODE_ENV !== 'production'
  }
  const header = req.headers.get('authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1] === secret : false
}

const Body = z.object({
  eventId: z.string().min(3).optional(),
  dryRun: z.boolean().optional(),
})

type ProcessResult = {
  eventId: string
  eventName: string
  notified?: {
    id: string
    email: string
    status: 'sent' | 'dry-run' | 'mail-failed'
  }
  skipped?: string
}

function formatDatum(datum: Date | null): string | null {
  if (!datum) return null
  try {
    return new Intl.DateTimeFormat('de-CH', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Zurich',
    }).format(datum)
  } catch {
    return datum.toISOString().slice(0, 10)
  }
}

async function processEvent(args: {
  eventId: string
  fristStunden: number
  dryRun: boolean
}): Promise<ProcessResult> {
  const event = await getEventById(args.eventId)
  if (!event) {
    return {
      eventId: args.eventId,
      eventName: '(unbekannt)',
      skipped: 'Event nicht gefunden.',
    }
  }

  // Nur freigeben, wenn es tatsächlich Kapazität gibt.
  if (event.kontingentVerfuegbar <= 0) {
    return {
      eventId: event.id,
      eventName: event.name,
      skipped: 'Keine freien Plätze.',
    }
  }

  if (event.status === 'Abgesagt' || event.status === 'Archiv') {
    return {
      eventId: event.id,
      eventName: event.name,
      skipped: `Event-Status ${event.status}.`,
    }
  }

  const eintrag = await getNaechsterWartender(event.id)
  if (!eintrag) {
    return {
      eventId: event.id,
      eventName: event.name,
      skipped: 'Niemand wartet.',
    }
  }

  if (args.dryRun) {
    return {
      eventId: event.id,
      eventName: event.name,
      notified: { id: eintrag.id, email: eintrag.email, status: 'dry-run' },
    }
  }

  // Status zuerst setzen → vermeidet Doppel-Benachrichtigung bei parallelem Aufruf.
  await setWartelistenStatus(eintrag.id, 'benachrichtigt', {
    benachrichtigtAm: new Date(),
  })

  const buchungsUrl = absoluteUrl(`/tickets/${event.id}/checkout`)
  const mail = await sendWartelistePlatzFrei({
    to: eintrag.email,
    data: {
      vorname: eintrag.vorname,
      eventName: event.name,
      eventDatum: formatDatum(event.datum),
      eventUhrzeit: event.uhrzeit,
      restaurantName: event.restaurantName,
      anzahlTickets: eintrag.anzahlTickets,
      buchungsUrl,
      fristStunden: args.fristStunden,
    },
  })

  return {
    eventId: event.id,
    eventName: event.name,
    notified: {
      id: eintrag.id,
      email: eintrag.email,
      status: mail.sent ? 'sent' : 'mail-failed',
    },
  }
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = Body.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültiger Body.' },
      { status: 400 },
    )
  }

  const einstellungen = await getEinstellungen().catch(() => ({}))
  const fristStunden = Number.isFinite(
    getNumber(einstellungen, 'warteliste_frist_stunden'),
  )
    ? getNumber(einstellungen, 'warteliste_frist_stunden')
    : 24

  const dryRun = parsed.data.dryRun ?? false
  const results: ProcessResult[] = []

  try {
    if (parsed.data.eventId) {
      results.push(
        await processEvent({
          eventId: parsed.data.eventId,
          fristStunden,
          dryRun,
        }),
      )
    } else {
      // Kein Event gegeben → alle kommenden Events prüfen.
      const events = await getKommendeEvents()
      for (const ev of events) {
        if (ev.kontingentVerfuegbar <= 0) continue
        results.push(
          await processEvent({
            eventId: ev.id,
            fristStunden,
            dryRun,
          }),
        )
      }
    }
  } catch (error) {
    console.error('[warteliste/check] Fehler', error)
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Unbekannt',
      },
      { status: 500 },
    )
  }

  const notified = results.filter((r) => r.notified?.status === 'sent').length
  console.info('[warteliste/check]', {
    dryRun,
    scanned: results.length,
    notified,
  })

  return NextResponse.json({
    ok: true,
    dryRun,
    fristStunden,
    scanned: results.length,
    notified,
    results,
  })
}
