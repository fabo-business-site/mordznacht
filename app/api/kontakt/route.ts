import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createKontaktanfrage, newsletterAnmelden } from '@/lib/airtable'
import { rateLimit, ipFromRequest } from '@/lib/utils/rateLimit'
import { sendKontaktNotification } from '@/lib/mail/send'

/**
 * POST /api/kontakt
 *
 * Nimmt eine Nachricht vom öffentlichen Kontaktformular entgegen.
 * - Validiert via Zod.
 * - Rate Limit: max. 3 Anfragen pro IP/Stunde (Spamschutz).
 * - Speichert in der Airtable-Tabelle Kontaktanfragen (Status "neu").
 * - Bei gesetzter Newsletter-Opt-In-Checkbox: Eintrag in Newsletter.
 * - Schritt 13 ergänzt Resend-Mails an info@mordznacht.com und Autoreply.
 */

const Schema = z.object({
  anrede: z.enum(['Herr', 'Frau', 'Divers']).optional(),
  vorname: z.string().min(2, 'Bitte Vornamen angeben.').max(80),
  nachname: z.string().min(2, 'Bitte Nachnamen angeben.').max(80),
  email: z.string().email('Ungültige E-Mail-Adresse.'),
  telefon: z.string().max(50).optional().or(z.literal('')),
  betreff: z.enum([
    'Allgemeine Anfrage',
    'Buchungsfrage',
    'Gruppen-/Firmenanlass',
    'Technisches Problem',
    'Presse / Medien',
    'Partnerschaft / Sponsoring',
    'Sonstiges',
  ]),
  nachricht: z
    .string()
    .min(20, 'Bitte mindestens 20 Zeichen.')
    .max(2000, 'Bitte maximal 2000 Zeichen.'),
  datenschutz: z.literal(true, {
    errorMap: () => ({ message: 'Bitte Datenschutz bestätigen.' }),
  }),
  newsletter: z.boolean().optional().default(false),
  website: z.string().max(0).optional().or(z.literal('')), // honeypot
})

export async function POST(req: Request) {
  const ip = ipFromRequest(req)
  const limit = rateLimit(`kontakt:${ip}`, 3, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      {
        error:
          'Du hast in der letzten Stunde bereits mehrere Nachrichten gesendet. Bitte versuche es später erneut.',
      },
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

  const data = parsed.data
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ ok: true })
  }

  try {
    await createKontaktanfrage({
      anrede: data.anrede,
      vorname: data.vorname,
      nachname: data.nachname,
      email: data.email,
      telefon: data.telefon || undefined,
      betreff: data.betreff,
      nachricht: data.nachricht,
      ip,
    })
  } catch (error) {
    console.error('[kontakt] Airtable-Insert fehlgeschlagen', error)
    return NextResponse.json(
      { error: 'Nachricht konnte nicht gespeichert werden.' },
      { status: 500 },
    )
  }

  // Benachrichtigung an Admin-Postfach — darf das Kontaktformular nicht blockieren.
  try {
    await sendKontaktNotification({
      data: {
        name: `${data.vorname} ${data.nachname}`,
        email: data.email,
        telefon: data.telefon || undefined,
        betreff: data.betreff,
        nachricht: data.nachricht,
      },
    })
  } catch (error) {
    console.error('[kontakt] Notification-Mail fehlgeschlagen', error)
  }

  if (data.newsletter) {
    try {
      await newsletterAnmelden({
        email: data.email,
        vorname: data.vorname,
        nachname: data.nachname,
        quelle: 'website',
      })
    } catch (error) {
      // Newsletter darf Kontaktformular nicht blockieren
      console.error('[kontakt] Newsletter-Opt-In fehlgeschlagen', error)
    }
  }

  return NextResponse.json({ ok: true })
}
