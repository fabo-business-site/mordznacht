import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createGruppenanfrage } from '@/lib/airtable'
import { rateLimit, ipFromRequest } from '@/lib/utils/rateLimit'

/**
 * POST /api/gruppen — Gruppenanfrage ab 10 Personen.
 * Schreibt in Airtable-Tabelle Gruppenanfragen (Status "neu").
 */

const Schema = z.object({
  vorname: z.string().min(2).max(80),
  nachname: z.string().min(2).max(80),
  firma: z.string().max(200).optional().or(z.literal('')),
  email: z.string().email(),
  telefon: z.string().min(5).max(50),
  anlass: z.enum([
    'Firmenanlass / Teambuilding',
    'Geburtstag / Jubiläum',
    'Vereinsanlass',
    'Junggesellinnenabschied',
    'Sonstiges',
  ]),
  stueckPraeferenz: z.string().max(200).optional().or(z.literal('')),
  zeitraumVon: z.string().optional().or(z.literal('')),
  zeitraumBis: z.string().optional().or(z.literal('')),
  anzahlPersonen: z.number().int().min(10, 'Mindestens 10 Personen.').max(500),
  menuPraeferenzen: z.string().max(1000).optional().or(z.literal('')),
  besondereWuensche: z.string().max(2000).optional().or(z.literal('')),
  quelle: z
    .enum([
      'Google / Internet',
      'Instagram / Facebook',
      'Empfehlung',
      'Zeitungsartikel',
      'War bereits Gast',
      'Sonstiges',
    ])
    .optional(),
  datenschutz: z.literal(true),
  website: z.string().max(0).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`gruppen:${ip}`, 3, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Zu viele Anfragen. Bitte später erneut versuchen.' },
      { status: 429 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültiger Body' }, { status: 400 })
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

  const d = parsed.data
  if (d.website && d.website.length > 0) {
    return NextResponse.json({ ok: true })
  }

  try {
    await createGruppenanfrage({
      vorname: d.vorname,
      nachname: d.nachname,
      firma: d.firma || undefined,
      email: d.email,
      telefon: d.telefon,
      anlass: d.anlass,
      stueckPraeferenz: d.stueckPraeferenz || undefined,
      zeitraumVon: d.zeitraumVon || undefined,
      zeitraumBis: d.zeitraumBis || undefined,
      anzahlPersonen: d.anzahlPersonen,
      menuPraeferenzen: d.menuPraeferenzen || undefined,
      besondereWuensche: d.besondereWuensche || undefined,
      quelle: d.quelle,
    })
  } catch (error) {
    console.error('[gruppen] Airtable-Insert fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Anfrage konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true })
}
