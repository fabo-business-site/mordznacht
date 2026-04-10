import { NextResponse } from 'next/server'
import { z } from 'zod'
import { newsletterAnmelden } from '@/lib/airtable'

/**
 * POST /api/newsletter
 *
 * Öffentliche Einzel-Anmeldung zum Newsletter (Footer-Formular, künftige
 * Landingpages). Setzt Quelle "website" und Tag "website-optin".
 */

const Schema = z.object({
  email: z.string().email('Ungültige E-Mail-Adresse.'),
  vorname: z.string().max(100).optional().or(z.literal('')),
  nachname: z.string().max(100).optional().or(z.literal('')),
  website: z.string().max(0).optional().or(z.literal('')), // honeypot
})

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültiger Body' }, { status: 400 })
  }

  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Bitte E-Mail prüfen.' },
      { status: 400 },
    )
  }

  if (parsed.data.website) return NextResponse.json({ ok: true })

  try {
    const result = await newsletterAnmelden({
      email: parsed.data.email,
      vorname: parsed.data.vorname || undefined,
      nachname: parsed.data.nachname || undefined,
      quelle: 'website',
    })
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    console.error('[newsletter] Anmeldung fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Anmeldung konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }
}
