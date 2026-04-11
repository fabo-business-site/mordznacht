import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  eintragenInWarteliste,
  getEventById,
} from '@/lib/airtable'
import { ipFromRequest, rateLimit } from '@/lib/utils/rateLimit'
import { sendWartelisteBestaetigung } from '@/lib/mail/send'

/**
 * POST /api/warteliste/eintragen
 *
 * Aus ZUSATZ_KAPAZITAET_WARTELISTE.md.
 *
 * Nimmt einen neuen Wartelisten-Eintrag für einen (ausverkauften) Event
 * entgegen und bestätigt per Mail. Kein Account nötig, keine Zahlung —
 * nur eine Reservierung des Interesses. FIFO-Auslieferung übernimmt
 * später /api/warteliste/check.
 */

const Schema = z.object({
  eventId: z.string().min(3),
  vorname: z.string().min(2, 'Bitte Vornamen angeben.').max(80),
  nachname: z.string().min(2, 'Bitte Nachnamen angeben.').max(80),
  email: z.string().email('Ungültige E-Mail-Adresse.'),
  telefon: z.string().max(50).optional().or(z.literal('')),
  anzahlTickets: z.coerce.number().int().min(1).max(20),
  menuOptionen: z.string().max(1000).optional().or(z.literal('')),
  datenschutz: z.literal(true, {
    errorMap: () => ({ message: 'Bitte Datenschutz bestätigen.' }),
  }),
  website: z.string().max(0).optional().or(z.literal('')), // honeypot
})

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

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`warteliste:${ip}`, 5, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      {
        error:
          'Du hast in der letzten Stunde bereits mehrere Wartelisten-Einträge erstellt. Bitte versuche es später erneut.',
      },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültiger Body.' }, { status: 400 })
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

  const data = parsed.data
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ ok: true })
  }

  const event = await getEventById(data.eventId)
  if (!event) {
    return NextResponse.json(
      { error: 'Event nicht gefunden.' },
      { status: 404 },
    )
  }
  if (event.status === 'Abgesagt' || event.status === 'Archiv') {
    return NextResponse.json(
      { error: 'Für diesen Event ist keine Warteliste mehr möglich.' },
      { status: 400 },
    )
  }

  try {
    await eintragenInWarteliste({
      eventId: data.eventId,
      vorname: data.vorname,
      nachname: data.nachname,
      email: data.email,
      telefon: data.telefon || undefined,
      anzahlTickets: data.anzahlTickets,
      menuOptionen: data.menuOptionen || undefined,
    })
  } catch (error) {
    console.error('[warteliste] Airtable-Insert fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Eintrag konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }

  // Bestätigungsmail — darf den Flow nicht blockieren.
  try {
    await sendWartelisteBestaetigung({
      to: data.email,
      data: {
        vorname: data.vorname,
        eventName: event.name,
        eventDatum: formatDatum(event.datum),
        eventUhrzeit: event.uhrzeit,
        anzahlTickets: data.anzahlTickets,
      },
    })
  } catch (error) {
    console.error(
      '[warteliste] Bestätigungsmail fehlgeschlagen',
      error,
    )
  }

  return NextResponse.json({ ok: true })
}
