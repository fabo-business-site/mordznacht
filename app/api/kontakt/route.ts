import { NextResponse } from 'next/server'
import { z } from 'zod'
import { newsletterAnmelden } from '@/lib/airtable'

/**
 * POST /api/kontakt
 *
 * Nimmt eine Nachricht vom öffentlichen Kontaktformular entgegen.
 * - Validiert via Zod.
 * - Schreibt den Eingang ins Server-Log (Schritt 13 ersetzt dies durch
 *   Resend-E-Mail an info@mordznacht.com + Bestätigung an Absender).
 * - Bei gesetzter Newsletter-Checkbox: Eintrag in Newsletter-Tabelle mit
 *   Tag "website-optin".
 *
 * Gibt bei Fehlern 400 mit "fields" für Feld-spezifische Fehler zurück,
 * oder 500 bei unerwartetem Serverfehler.
 */

const KontaktSchema = z.object({
  name: z.string().min(2, 'Bitte Namen angeben.').max(100),
  email: z.string().email('Ungültige E-Mail-Adresse.'),
  telefon: z.string().max(50).optional().or(z.literal('')),
  betreff: z.string().max(200).optional().or(z.literal('')),
  nachricht: z.string().min(10, 'Bitte mindestens 10 Zeichen.').max(5000),
  newsletter: z.boolean().optional().default(false),
  // Honeypot — muss leer bleiben
  website: z.string().max(0).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Ungültiger Body' }, { status: 400 })
  }

  const parsed = KontaktSchema.safeParse(body)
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

  // Honeypot — Bot? Wir antworten freundlich mit 200, loggen aber nichts.
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ ok: true })
  }

  // TODO Schritt 13: Resend-Mail an info@mordznacht.com + Autoreply.
  // Bis dahin in Server-Log damit nichts verloren geht.
  console.log('[kontakt] neue Anfrage', {
    name: data.name,
    email: data.email,
    telefon: data.telefon || null,
    betreff: data.betreff || null,
    nachrichtLength: data.nachricht.length,
    newsletter: data.newsletter,
    ts: new Date().toISOString(),
  })

  if (data.newsletter) {
    const [vorname, ...rest] = data.name.trim().split(/\s+/)
    const nachname = rest.join(' ') || undefined
    try {
      await newsletterAnmelden({
        email: data.email,
        vorname,
        nachname,
        quelle: 'website',
      })
    } catch (error) {
      // Newsletter-Fehler dürfen das Kontaktformular nicht blockieren.
      console.error('[kontakt] Newsletter-Opt-In fehlgeschlagen', error)
    }
  }

  return NextResponse.json({ ok: true })
}
