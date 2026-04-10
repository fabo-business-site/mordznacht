import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import {
  getBuchungById,
  setBuchungStatus,
  markGutscheinEingeloest,
  validateGutschein,
} from '@/lib/airtable'
import { formatZahlungsreferenz } from '@/lib/llb/client'
import { fulfillBuchung } from '@/lib/tickets/fulfill'
import { sendBuchungsbestaetigungForBuchung } from '@/lib/mail/send'

/**
 * POST /api/admin/buchungen/[id]/confirm-llb
 *
 * Nur für admin_finanzen (oder super_admin). Markiert eine LLB-Buchung
 * manuell als "Bezahlt" — wird aus dem späteren Finanz-Manager aufgerufen,
 * sobald der Zahlungseingang im LLB-Konto sichtbar ist.
 *
 * Body (optional):
 *   { llbReferenz?: string, bezahltAm?: string (ISO-Date) }
 *
 * Solange die LLB keine API liefert, ist das der einzige Weg, eine
 * Rechnungsbuchung in Airtable zu bestätigen. Idempotent: eine bereits
 * bezahlte Buchung wird unverändert zurückgegeben.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  llbReferenz: z.string().trim().max(100).optional(),
  bezahltAm: z.string().datetime().optional(),
})

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await auth()
  const rollen = session?.user?.rollen ?? []
  const darf =
    rollen.includes('super_admin') || rollen.includes('admin_finanzen')
  if (!darf) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültiger Request-Body.' },
      { status: 400 },
    )
  }

  const buchung = await getBuchungById(params.id)
  if (!buchung) {
    return NextResponse.json(
      { error: 'Buchung nicht gefunden.' },
      { status: 404 },
    )
  }

  if (buchung.status === 'Bezahlt') {
    return NextResponse.json({ ok: true, buchung, alreadyPaid: true })
  }
  if (buchung.status === 'Storniert' || buchung.status === 'Abgelaufen') {
    return NextResponse.json(
      {
        error: `Buchung ist ${buchung.status} — kann nicht mehr bestätigt werden.`,
      },
      { status: 409 },
    )
  }

  const referenz =
    parsed.data.llbReferenz ??
    formatZahlungsreferenz(buchung.buchungsnummer) ??
    buchung.id
  const bezahltAm = parsed.data.bezahltAm ?? new Date().toISOString()

  const updated = await setBuchungStatus(params.id, 'Bezahlt', {
    BezahltAm: bezahltAm,
    LLBReferenz: referenz,
    Zahlungsreferenz: referenz,
  })

  // Gutschein einlösen, falls einer mit der Buchung verknüpft war.
  if (updated.gutscheinCode) {
    try {
      const g = await validateGutschein(updated.gutscheinCode)
      if (g.ok) {
        const label =
          formatZahlungsreferenz(updated.buchungsnummer) ?? updated.id
        await markGutscheinEingeloest(g.id, label)
      }
    } catch (err) {
      console.error(
        '[admin/confirm-llb] Gutschein-Einlösung fehlgeschlagen',
        err,
      )
    }
  }

  // Schritt 12/13: Tickets + PDF + Cloudinary-Upload + Bestätigungsmail.
  let pdfUrl: string | null = null
  try {
    const result = await fulfillBuchung(params.id)
    pdfUrl = result.pdfUrl
    await sendBuchungsbestaetigungForBuchung({
      buchungId: params.id,
      pdfBuffer: result.pdfBuffer,
      pdfUrl: result.pdfUrl,
      buchungHint: updated,
    })
  } catch (err) {
    console.error('[admin/confirm-llb] fulfill/mail fehlgeschlagen', err)
  }

  return NextResponse.json({ ok: true, buchung: updated, pdfUrl })
}
