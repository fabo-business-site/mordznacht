/**
 * CMS-Wrapper — Schreibseitige Helfer für Stücke, News, FAQ und Seiteninhalt.
 *
 * Die Leseseite (getAlleStuecke, getPublizierteNews, getAktiveFaq,
 * getSeiteninhalt) lebt bewusst in lib/airtable/content.ts, weil sie auch
 * von der Public-Website genutzt wird. Hier im CMS-Wrapper geht es nur um:
 *
 *  - zusätzliche Reads für den Admin-Bereich (inkl. Entwürfe/Archiv)
 *  - Create / Update
 *  - Delete (nur FAQ hart-deleted; Stücke/News per Status Archiv/Entwurf)
 */

import {
  listAll,
  getById,
  createOne,
  updateOne,
  deleteOne,
  AirtableError,
} from './client'
import { TABLES } from './tables'

// ─────────────────────────────────────────────────────────────────────────────
// Stücke
// ─────────────────────────────────────────────────────────────────────────────

export type CmsStueck = {
  id: string
  titel: string
  slug: string
  kurzbeschreibung: string | null
  beschreibung: string | null
  bildUrl: string | null
  status: 'Aktiv' | 'Archiv'
  seoTitel: string | null
  seoBeschreibung: string | null
}

type StueckFields = {
  Titel?: string
  Slug?: string
  Kurzbeschreibung?: string
  Beschreibung?: string
  BildURL?: string
  Status?: 'Aktiv' | 'Archiv'
  SeoTitel?: string
  SeoBeschreibung?: string
}

function rowToCmsStueck(r: { id: string; fields: StueckFields }): CmsStueck {
  return {
    id: r.id,
    titel: r.fields.Titel ?? '',
    slug: r.fields.Slug ?? '',
    kurzbeschreibung: r.fields.Kurzbeschreibung ?? null,
    beschreibung: r.fields.Beschreibung ?? null,
    bildUrl: r.fields.BildURL ?? null,
    status: r.fields.Status ?? 'Aktiv',
    seoTitel: r.fields.SeoTitel ?? null,
    seoBeschreibung: r.fields.SeoBeschreibung ?? null,
  }
}

export async function cmsListStuecke(): Promise<CmsStueck[]> {
  const records = await listAll<StueckFields>(TABLES.Stuecke, {
    sort: [
      { field: 'Status', direction: 'asc' },
      { field: 'Titel', direction: 'asc' },
    ],
  })
  return records.map(rowToCmsStueck)
}

export async function cmsGetStueck(id: string): Promise<CmsStueck | null> {
  try {
    const record = await getById<StueckFields>(TABLES.Stuecke, id)
    return record ? rowToCmsStueck(record) : null
  } catch (err) {
    if (err instanceof AirtableError && err.status === 404) return null
    throw err
  }
}

export type StueckInput = {
  titel: string
  slug: string
  kurzbeschreibung?: string | null
  beschreibung?: string | null
  bildUrl?: string | null
  status: 'Aktiv' | 'Archiv'
  seoTitel?: string | null
  seoBeschreibung?: string | null
}

function stueckInputToFields(input: StueckInput): StueckFields {
  return {
    Titel: input.titel,
    Slug: input.slug,
    Kurzbeschreibung: input.kurzbeschreibung ?? undefined,
    Beschreibung: input.beschreibung ?? undefined,
    BildURL: input.bildUrl ?? undefined,
    Status: input.status,
    SeoTitel: input.seoTitel ?? undefined,
    SeoBeschreibung: input.seoBeschreibung ?? undefined,
  }
}

export async function cmsCreateStueck(
  input: StueckInput,
): Promise<CmsStueck> {
  const record = await createOne<StueckFields>(
    TABLES.Stuecke,
    stueckInputToFields(input),
  )
  return rowToCmsStueck(record)
}

export async function cmsUpdateStueck(
  id: string,
  input: StueckInput,
): Promise<CmsStueck> {
  const record = await updateOne<StueckFields>(
    TABLES.Stuecke,
    id,
    stueckInputToFields(input),
  )
  return rowToCmsStueck(record)
}

// ─────────────────────────────────────────────────────────────────────────────
// News
// ─────────────────────────────────────────────────────────────────────────────

export type NewsKategorie = 'news' | 'zeitungsartikel' | 'pressemitteilung'
export type NewsStatus = 'entwurf' | 'publiziert'

export type CmsNews = {
  id: string
  titel: string
  slug: string
  kurzbeschreibung: string | null
  inhalt: string
  titelbildUrl: string | null
  kategorie: NewsKategorie
  status: NewsStatus
  publiziertAm: string | null
}

type NewsFields = {
  Titel?: string
  Slug?: string
  Kurzbeschreibung?: string
  Inhalt?: string
  TitelbildURL?: string
  Kategorie?: NewsKategorie
  Status?: NewsStatus
  PubliziertAm?: string
}

function rowToCmsNews(r: { id: string; fields: NewsFields }): CmsNews {
  return {
    id: r.id,
    titel: r.fields.Titel ?? '',
    slug: r.fields.Slug ?? '',
    kurzbeschreibung: r.fields.Kurzbeschreibung ?? null,
    inhalt: r.fields.Inhalt ?? '',
    titelbildUrl: r.fields.TitelbildURL ?? null,
    kategorie: r.fields.Kategorie ?? 'news',
    status: r.fields.Status ?? 'entwurf',
    publiziertAm: r.fields.PubliziertAm ?? null,
  }
}

export async function cmsListNews(): Promise<CmsNews[]> {
  const records = await listAll<NewsFields>(TABLES.News, {
    sort: [
      { field: 'Status', direction: 'asc' },
      { field: 'PubliziertAm', direction: 'desc' },
    ],
  })
  return records.map(rowToCmsNews)
}

export async function cmsGetNews(id: string): Promise<CmsNews | null> {
  try {
    const record = await getById<NewsFields>(TABLES.News, id)
    return record ? rowToCmsNews(record) : null
  } catch (err) {
    if (err instanceof AirtableError && err.status === 404) return null
    throw err
  }
}

export type NewsInput = {
  titel: string
  slug: string
  kurzbeschreibung?: string | null
  inhalt: string
  titelbildUrl?: string | null
  kategorie: NewsKategorie
  status: NewsStatus
  publiziertAm?: string | null
}

function newsInputToFields(input: NewsInput): NewsFields {
  return {
    Titel: input.titel,
    Slug: input.slug,
    Kurzbeschreibung: input.kurzbeschreibung ?? undefined,
    Inhalt: input.inhalt,
    TitelbildURL: input.titelbildUrl ?? undefined,
    Kategorie: input.kategorie,
    Status: input.status,
    PubliziertAm: input.publiziertAm ?? undefined,
  }
}

export async function cmsCreateNews(input: NewsInput): Promise<CmsNews> {
  const record = await createOne<NewsFields>(
    TABLES.News,
    newsInputToFields(input),
  )
  return rowToCmsNews(record)
}

export async function cmsUpdateNews(
  id: string,
  input: NewsInput,
): Promise<CmsNews> {
  const record = await updateOne<NewsFields>(
    TABLES.News,
    id,
    newsInputToFields(input),
  )
  return rowToCmsNews(record)
}

// ─────────────────────────────────────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────────────────────────────────────

export type CmsFaq = {
  id: string
  frage: string
  antwort: string
  reihenfolge: number
  aktiv: boolean
}

type FaqFields = {
  Frage?: string
  Antwort?: string
  Reihenfolge?: number
  Aktiv?: boolean
}

function rowToCmsFaq(r: { id: string; fields: FaqFields }): CmsFaq {
  return {
    id: r.id,
    frage: r.fields.Frage ?? '',
    antwort: r.fields.Antwort ?? '',
    reihenfolge: r.fields.Reihenfolge ?? 0,
    aktiv: r.fields.Aktiv ?? false,
  }
}

export async function cmsListFaq(): Promise<CmsFaq[]> {
  const records = await listAll<FaqFields>(TABLES.FAQ, {
    sort: [{ field: 'Reihenfolge', direction: 'asc' }],
  })
  return records.map(rowToCmsFaq)
}

export type FaqInput = {
  frage: string
  antwort: string
  reihenfolge: number
  aktiv: boolean
}

export async function cmsCreateFaq(input: FaqInput): Promise<CmsFaq> {
  const record = await createOne<FaqFields>(TABLES.FAQ, {
    Frage: input.frage,
    Antwort: input.antwort,
    Reihenfolge: input.reihenfolge,
    Aktiv: input.aktiv,
  })
  return rowToCmsFaq(record)
}

export async function cmsUpdateFaq(
  id: string,
  input: FaqInput,
): Promise<CmsFaq> {
  const record = await updateOne<FaqFields>(TABLES.FAQ, id, {
    Frage: input.frage,
    Antwort: input.antwort,
    Reihenfolge: input.reihenfolge,
    Aktiv: input.aktiv,
  })
  return rowToCmsFaq(record)
}

export async function cmsDeleteFaq(id: string): Promise<void> {
  await deleteOne(TABLES.FAQ, id)
}

// ─────────────────────────────────────────────────────────────────────────────
// Seiteninhalt (Key-Value)
// ─────────────────────────────────────────────────────────────────────────────

type SeiteninhaltFields = {
  Key?: string
  Value?: string
}

export type CmsSeiteninhalt = {
  id: string
  key: string
  value: string
}

export async function cmsListSeiteninhalt(): Promise<CmsSeiteninhalt[]> {
  const records = await listAll<SeiteninhaltFields>(TABLES.Seiteninhalt, {
    sort: [{ field: 'Key', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    key: r.fields.Key ?? '',
    value: r.fields.Value ?? '',
  }))
}

/**
 * Upsert eines Seiteninhalt-Keys. Wird beim Speichern der Liste
 * pro geändertem Key einmal aufgerufen.
 */
export async function cmsUpsertSeiteninhalt(
  key: string,
  value: string,
): Promise<void> {
  const existing = await listAll<SeiteninhaltFields>(TABLES.Seiteninhalt, {
    filterByFormula: `{Key} = "${key.replace(/"/g, '\\"')}"`,
    maxRecords: 1,
  })
  if (existing[0]) {
    await updateOne(TABLES.Seiteninhalt, existing[0].id, { Value: value })
  } else {
    await createOne(TABLES.Seiteninhalt, { Key: key, Value: value })
  }
}

export async function cmsDeleteSeiteninhalt(id: string): Promise<void> {
  await deleteOne(TABLES.Seiteninhalt, id)
}
