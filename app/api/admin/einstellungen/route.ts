import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  setEinstellung,
  type EinstellungKey,
} from '@/lib/airtable/einstellungen'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ALLOWED_KEYS: EinstellungKey[] = [
  'storno_frist_stunden',
  'umbuchung_frist_stunden',
  'bearbeitungsgebuehr',
  'stripe_gebuehr_abziehen',
  'gutschein_option_aktiv',
  'geldrueck_option_aktiv',
  'mindestbelegung_warnschwelle_tage',
  'warteliste_frist_stunden',
  'warteliste_knapp_schwelle',
  'scanner_ton_aktiv',
  'scanner_vibration_aktiv',
  'scanner_auto_weiter_sekunden',
]

const NUMBER_KEYS = new Set<EinstellungKey>([
  'storno_frist_stunden',
  'umbuchung_frist_stunden',
  'bearbeitungsgebuehr',
  'mindestbelegung_warnschwelle_tage',
  'warteliste_frist_stunden',
  'warteliste_knapp_schwelle',
  'scanner_auto_weiter_sekunden',
])

const BOOLEAN_KEYS = new Set<EinstellungKey>([
  'stripe_gebuehr_abziehen',
  'gutschein_option_aktiv',
  'geldrueck_option_aktiv',
  'scanner_ton_aktiv',
  'scanner_vibration_aktiv',
])

const bodySchema = z.object({
  values: z.record(z.string(), z.string()),
})

function isEinstellungKey(k: string): k is EinstellungKey {
  return (ALLOWED_KEYS as string[]).includes(k)
}

export async function PATCH(req: Request) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  const raw = await req.json().catch(() => ({}))
  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ungültige Eingaben.' },
      { status: 400 },
    )
  }

  // Validate each key/value
  const normalized: { key: EinstellungKey; value: string }[] = []
  for (const [key, rawValue] of Object.entries(parsed.data.values)) {
    if (!isEinstellungKey(key)) {
      return NextResponse.json(
        { error: `Unbekannter Schlüssel: ${key}` },
        { status: 400 },
      )
    }
    if (NUMBER_KEYS.has(key)) {
      const n = Number.parseFloat(rawValue)
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json(
          { error: `Ungültige Zahl für ${key}.` },
          { status: 400 },
        )
      }
      normalized.push({ key, value: String(n) })
    } else if (BOOLEAN_KEYS.has(key)) {
      const lower = rawValue.toLowerCase()
      if (lower !== 'true' && lower !== 'false') {
        return NextResponse.json(
          { error: `Ungültiger Boolean für ${key}.` },
          { status: 400 },
        )
      }
      normalized.push({ key, value: lower })
    } else {
      normalized.push({ key, value: rawValue })
    }
  }

  try {
    for (const { key, value } of normalized) {
      await setEinstellung(key, value)
    }
    return NextResponse.json({ ok: true, count: normalized.length })
  } catch (err) {
    console.error('[admin/einstellungen] patch fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Einstellungen konnten nicht gespeichert werden.' },
      { status: 500 },
    )
  }
}
