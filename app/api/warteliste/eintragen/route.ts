import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  eintragenInWarteliste,
  getEventById,
  getWartelisteByEvent,
} from '@/lib/airtable'
import { ipFromRequest, rateLimit } from '@/lib/utils/rateLimit'
import { sendWartelisteBestaetigung } from '@/lib/mail/send'
import { formatDatum } from '@/lib/utils/date'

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

  // Duplikat-Check: Gibt es bereits einen wartenden Eintrag mit dieser E-Mail?
  try {
    const bestehende = await getWartelisteByEvent(data.eventId)
    const duplikat = bestehende.find(
      (e) =>
        e.status === 'wartend' &&
        e.email.toLowerCase() === data.email.trim().toLowerCase(),
    )
    if (duplikat) {
      return NextResponse.json(
        {
          error:
            'Du bist bereits auf der Warteliste für dieses Event eingetragen. Wir melden uns, sobald ein Platz frei wird.',
        },
        { status: 409 },
      )
    }
  } catch (error) {
    console.error('[warteliste] Duplikat-Check fehlgeschlagen', error)
    // Weiter machen — besser ein mögliches Duplikat als gar keinen Eintrag.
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
