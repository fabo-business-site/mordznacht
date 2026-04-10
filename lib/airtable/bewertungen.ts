/**
 * Bewertungen-Wrapper.
 *
 * Schreibt neue Bewertungen (Status = "neu", moderationspflichtig) und
 * liest genehmigte Bewertungen für die öffentliche Anzeige.
 *
 * Formula-Felder sind per API nicht erstellbar — deshalb berechnen wir
 * DurchschnittSterne hier im Code.
 */

import { createOne, listAll } from './client'
import { TABLES } from './tables'

export type BewertungQuelle = 'qr_code' | 'mail' | 'dashboard'
export type BewertungStatus = 'neu' | 'genehmigt' | 'abgelehnt' | 'verborgen'
export type Weiterempfehlung =
  | 'ja_definitiv'
  | 'eher_ja'
  | 'eher_nein'
  | 'nein'

export type Bewertung = {
  id: string
  oeffentlicherName: string | null
  quelle: BewertungQuelle
  sterneShow: number
  sterneEssen: number
  sterneService: number
  sterneGesamt: number
  durchschnitt: number
  kommentar: string | null
  weiterempfehlung: Weiterempfehlung | null
  status: BewertungStatus
  veroeffentlichtAm: Date | null
  erstelltAm: Date | null
  eventId: string | null
}

type BewertungFields = {
  OeffentlicherName?: string
  Quelle?: BewertungQuelle
  SterneShow?: number
  SterneEssen?: number
  SterneService?: number
  SterneGesamt?: number
  DurchschnittSterne?: number
  Kommentar?: string
  Weiterempfehlung?: Weiterempfehlung
  Status?: BewertungStatus
  VeroeffentlichtAm?: string
  ErstelltAm?: string
  IP?: string
  EventID?: string[]
  BuchungID?: string[]
}

function durchschnitt(
  show: number,
  essen: number,
  service: number,
  gesamt: number,
): number {
  return Math.round(((show + essen + service + gesamt) / 4) * 100) / 100
}

export async function createBewertung(input: {
  eventId?: string
  buchungId?: string
  quelle: BewertungQuelle
  sterneShow: number
  sterneEssen: number
  sterneService: number
  sterneGesamt: number
  kommentar?: string
  weiterempfehlung?: Weiterempfehlung
  oeffentlicherName?: string
  ip?: string
}) {
  const avg = durchschnitt(
    input.sterneShow,
    input.sterneEssen,
    input.sterneService,
    input.sterneGesamt,
  )
  return createOne<BewertungFields>(TABLES.Bewertungen, {
    OeffentlicherName: input.oeffentlicherName || 'Anonym',
    Quelle: input.quelle,
    SterneShow: input.sterneShow,
    SterneEssen: input.sterneEssen,
    SterneService: input.sterneService,
    SterneGesamt: input.sterneGesamt,
    DurchschnittSterne: avg,
    Kommentar: input.kommentar,
    Weiterempfehlung: input.weiterempfehlung,
    Status: 'neu',
    ErstelltAm: new Date().toISOString(),
    IP: input.ip,
    EventID: input.eventId ? [input.eventId] : undefined,
    BuchungID: input.buchungId ? [input.buchungId] : undefined,
  })
}

function rowToBewertung(
  r: { id: string; fields: BewertungFields },
): Bewertung {
  return {
    id: r.id,
    oeffentlicherName: r.fields.OeffentlicherName ?? null,
    quelle: r.fields.Quelle ?? 'qr_code',
    sterneShow: r.fields.SterneShow ?? 0,
    sterneEssen: r.fields.SterneEssen ?? 0,
    sterneService: r.fields.SterneService ?? 0,
    sterneGesamt: r.fields.SterneGesamt ?? 0,
    durchschnitt: r.fields.DurchschnittSterne ?? 0,
    kommentar: r.fields.Kommentar ?? null,
    weiterempfehlung: r.fields.Weiterempfehlung ?? null,
    status: r.fields.Status ?? 'neu',
    veroeffentlichtAm: r.fields.VeroeffentlichtAm
      ? new Date(r.fields.VeroeffentlichtAm)
      : null,
    erstelltAm: r.fields.ErstelltAm ? new Date(r.fields.ErstelltAm) : null,
    eventId: r.fields.EventID?.[0] ?? null,
  }
}

/**
 * Lädt alle genehmigten Bewertungen (für öffentliche Anzeige).
 */
export async function getGenehmigteBewertungen(
  limit?: number,
): Promise<Bewertung[]> {
  const records = await listAll<BewertungFields>(TABLES.Bewertungen, {
    filterByFormula: `{Status} = "genehmigt"`,
    sort: [{ field: 'ErstelltAm', direction: 'desc' }],
    maxRecords: limit,
  })
  return records.map(rowToBewertung)
}

/**
 * Aggregiert Durchschnitte und Anzahl für die öffentliche Übersicht.
 * Ist leise bei Airtable-Fehlern — Startseite darf nicht crashen.
 */
export async function getBewertungsStats(): Promise<{
  anzahl: number
  durchschnitt: number
  weiterempfehlungProzent: number
}> {
  try {
    const all = await getGenehmigteBewertungen()
    if (all.length === 0)
      return { anzahl: 0, durchschnitt: 0, weiterempfehlungProzent: 0 }
    const sum = all.reduce((acc, b) => acc + b.durchschnitt, 0)
    const empfehlungen = all.filter(
      (b) => b.weiterempfehlung === 'ja_definitiv' || b.weiterempfehlung === 'eher_ja',
    ).length
    return {
      anzahl: all.length,
      durchschnitt: Math.round((sum / all.length) * 10) / 10,
      weiterempfehlungProzent: Math.round((empfehlungen / all.length) * 100),
    }
  } catch {
    return { anzahl: 0, durchschnitt: 0, weiterempfehlungProzent: 0 }
  }
}
