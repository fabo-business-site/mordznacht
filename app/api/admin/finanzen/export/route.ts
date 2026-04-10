import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getAlleBuchungen,
  type BuchungStatus,
} from '@/lib/airtable/buchungen'

/**
 * GET /api/admin/finanzen/export?von=YYYY-MM-DD&bis=YYYY-MM-DD&status=Bezahlt
 *
 * Liefert eine CSV-Datei mit Buchungen. Separator: Semikolon (Excel-DE),
 * Encoding: UTF-8 mit BOM, Dezimal: Punkt. Nur super_admin/admin_finanzen.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STATUS_WERTE: (BuchungStatus | 'Alle')[] = [
  'Alle',
  'Reserviert',
  'Bezahlt',
  'Storniert',
  'Abgelaufen',
]

function csvEscape(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return ''
  const s = String(v)
  if (s.includes(';') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export async function GET(req: Request) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN])) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  const url = new URL(req.url)
  const von = url.searchParams.get('von') ?? undefined
  const bis = url.searchParams.get('bis') ?? undefined
  const statusRaw = url.searchParams.get('status') ?? 'Alle'
  const status = (
    STATUS_WERTE.includes(statusRaw as BuchungStatus | 'Alle')
      ? statusRaw
      : 'Alle'
  ) as BuchungStatus | 'Alle'

  let buchungen
  try {
    buchungen = await getAlleBuchungen({
      status,
      vonDatum: von,
      bisDatum: bis,
    })
  } catch (err) {
    console.error('[admin/export] Airtable-Fehler', err)
    return NextResponse.json(
      { error: 'Export fehlgeschlagen.' },
      { status: 500 },
    )
  }

  const header = [
    'Buchungsnummer',
    'Datum',
    'Event',
    'Kunde_Email',
    'Anzahl_Tickets',
    'Gesamtpreis',
    'Gutschein_Code',
    'Gutschein_Abzug',
    'Endbetrag',
    'Zahlungsmethode',
    'Status',
  ]

  const rows = buchungen.map((b) => [
    b.buchungsnummer ?? '',
    b.buchungsdatum ? b.buchungsdatum.toISOString().slice(0, 10) : '',
    b.eventName ?? '',
    b.kundeEmail ?? '',
    b.anzahlTickets,
    b.gesamtpreis.toFixed(2),
    b.gutscheinCode ?? '',
    b.gutscheinAbzug.toFixed(2),
    b.endbetrag.toFixed(2),
    b.zahlungsmethode ?? '',
    b.status,
  ])

  const bom = '\uFEFF'
  const csv =
    bom +
    [header, ...rows]
      .map((row) => row.map(csvEscape).join(';'))
      .join('\r\n') +
    '\r\n'

  const heute = new Date().toISOString().slice(0, 10)
  const filename = `mordznacht-buchungen-${heute}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
