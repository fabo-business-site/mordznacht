import { NextResponse } from 'next/server'
import { z } from 'zod'
import { hashPassword } from '@/lib/auth/password'
import { createCustomer, getUserByEmail } from '@/lib/auth/users'

export const runtime = 'nodejs'

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Bitte Namen angeben.').max(100),
  email: z.string().trim().toLowerCase().email('Ungültige E-Mail-Adresse.'),
  password: z.string().min(8, 'Mindestens 8 Zeichen.').max(200),
})

/**
 * POST /api/auth/register
 * Legt einen neuen Kunden an (kunde-Rolle, Double-Opt-In).
 *
 * Solange der Airtable-Layer (Schritt 7) fehlt, werfen createCustomer &
 * getUserByEmail einen NotImplementedError. Der Handler fängt das ab und
 * gibt 501 zurück, damit das Frontend eine verständliche Meldung anzeigt.
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Ungültiges Anfrage-Format.' },
      { status: 400 },
    )
  }

  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string') fields[key] = issue.message
    }
    return NextResponse.json(
      { error: 'Bitte Eingaben prüfen.', fields },
      { status: 400 },
    )
  }

  const { name, email, password } = parsed.data

  try {
    const existing = await getUserByEmail(email)
    if (existing) {
      return NextResponse.json(
        {
          error: 'Für diese E-Mail existiert bereits ein Konto.',
          fields: { email: 'Bereits registriert.' },
        },
        { status: 409 },
      )
    }

    const passwordHash = await hashPassword(password)
    const user = await createCustomer({ name, email, passwordHash })

    // TODO (Schritt 7/9): Double-Opt-In Mail via Resend versenden
    //   - Token generieren, in Users.InviteToken speichern (7 Tage)
    //   - Mail mit Link /bestaetigen?token=xyz
    return NextResponse.json({ ok: true, userId: user.id }, { status: 201 })
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'NotImplementedError'
    ) {
      // Schritt 5-Provisorium: Airtable-Layer fehlt noch.
      return NextResponse.json(
        {
          error:
            'Registrierung ist noch nicht verfügbar — Datenbank-Integration folgt in Kürze.',
        },
        { status: 501 },
      )
    }
    console.error('[register] unexpected error', error)
    return NextResponse.json(
      { error: 'Registrierung fehlgeschlagen.' },
      { status: 500 },
    )
  }
}
