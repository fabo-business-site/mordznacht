/**
 * Content-Queries für die öffentliche Website.
 *
 * Liest aus den Airtable-Tabellen Stuecke, Restaurants, Sponsoren,
 * Schauspieler, Seiteninhalt, FAQ, News, Rechtliche_Texte, Team_Mitglieder.
 *
 * Die Rückgabe-Typen sind IDENTISCH zu den Stubs in lib/content/static.ts,
 * damit Home-Components etc. unverändert bleiben wenn wir hier umstellen.
 *
 * Alle Reads sind cacheable — in Schritt 8/9 können wir revalidate-Tags
 * ergänzen sobald die Seiten unter load stehen.
 */

import { listAll } from './client'
import { TABLES } from './tables'

// ---------- Gemeinsame Form-Typen (spiegeln lib/content/static.ts) ----------

export type Stueck = {
  id: string
  titel: string
  slug: string
  kurzbeschreibung?: string | null
  beschreibung?: string | null
  bildUrl?: string | null
  galerieBilder?: string[]
  status: 'aktiv' | 'archiv'
  seoTitel?: string | null
  seoBeschreibung?: string | null
}

export type Restaurant = {
  id: string
  name: string
  logoUrl?: string | null
  adresse?: string | null
  plz?: string | null
  ort?: string | null
  website?: string | null
  aktiv: boolean
}

export type Sponsor = {
  id: string
  name: string
  logoUrl?: string | null
  website?: string | null
  aktiv: boolean
}

export type Schauspieler = {
  id: string
  vorname: string
  nachname: string
  profilbildUrl?: string | null
  bio?: string | null
  rollenBeschreibung?: string | null
  aktiv: boolean
}

export type FaqItem = {
  id: string
  frage: string
  antwort: string
  reihenfolge: number
  aktiv: boolean
}

export type NewsArtikel = {
  id: string
  titel: string
  slug: string
  kurzbeschreibung?: string | null
  inhalt: string
  titelbildUrl?: string | null
  kategorie: 'news' | 'zeitungsartikel' | 'pressemitteilung'
  status: 'entwurf' | 'publiziert'
  publiziertAm: Date | null
}

export type TeamMitglied = {
  id: string
  vorname: string
  nachname: string
  funktion: string | null
  kategorie: 'autor' | 'vorstand' | 'organisator'
  bio: string | null
  fotoUrl: string | null
  reihenfolge: number
  aktiv: boolean
}

// ---------- Airtable-Raw-Field-Typen ----------

type StueckFields = {
  Titel?: string
  Slug?: string
  Kurzbeschreibung?: string
  Beschreibung?: string
  BildURL?: string
  GalerieBilder?: { url: string }[]
  Status?: 'Aktiv' | 'Archiv'
  SeoTitel?: string
  SeoBeschreibung?: string
}

type RestaurantFields = {
  Name?: string
  LogoURL?: string
  Adresse?: string
  PLZ?: string
  Ort?: string
  Website?: string
  Aktiv?: boolean
}

type SponsorFields = {
  Name?: string
  LogoURL?: string
  Website?: string
  Aktiv?: boolean
}

type SchauspielerFields = {
  Vorname?: string
  Nachname?: string
  ProfilbildURL?: string
  Bio?: string
  RollenBeschreibung?: string
  Aktiv?: boolean
}

type FaqFields = {
  Frage?: string
  Antwort?: string
  Reihenfolge?: number
  Aktiv?: boolean
}

type NewsFields = {
  Titel?: string
  Slug?: string
  Kurzbeschreibung?: string
  Inhalt?: string
  TitelbildURL?: string
  Kategorie?: 'news' | 'zeitungsartikel' | 'pressemitteilung'
  Status?: 'entwurf' | 'publiziert'
  PubliziertAm?: string
}

type TeamFields = {
  Vorname?: string
  Nachname?: string
  Funktion?: string
  Kategorie?: 'autor' | 'vorstand' | 'organisator'
  Bio?: string
  FotoURL?: string
  Reihenfolge?: number
  Aktiv?: boolean
}

type SeiteninhaltFields = {
  Key?: string
  Value?: string
}

type RechtlicheFields = {
  Key?: string
  Inhalt?: string
}

// ---------- Queries ----------

export async function getAlleStuecke(): Promise<Stueck[]> {
  const records = await listAll<StueckFields>(TABLES.Stuecke, {
    filterByFormula: `{Status} = "Aktiv"`,
    sort: [{ field: 'Titel', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    titel: r.fields.Titel ?? '',
    slug: r.fields.Slug ?? '',
    kurzbeschreibung: r.fields.Kurzbeschreibung ?? null,
    beschreibung: r.fields.Beschreibung ?? null,
    bildUrl: r.fields.BildURL ?? null,
    galerieBilder: r.fields.GalerieBilder?.map((a) => a.url) ?? [],
    status: (r.fields.Status?.toLowerCase() as 'aktiv' | 'archiv') ?? 'aktiv',
    seoTitel: r.fields.SeoTitel ?? null,
    seoBeschreibung: r.fields.SeoBeschreibung ?? null,
  }))
}

export async function getStueckBySlug(
  slug: string,
): Promise<Stueck | null> {
  const records = await listAll<StueckFields>(TABLES.Stuecke, {
    filterByFormula: `{Slug} = "${slug.replace(/"/g, '\\"')}"`,
    maxRecords: 1,
  })
  const r = records[0]
  if (!r) return null
  return {
    id: r.id,
    titel: r.fields.Titel ?? '',
    slug: r.fields.Slug ?? '',
    kurzbeschreibung: r.fields.Kurzbeschreibung ?? null,
    beschreibung: r.fields.Beschreibung ?? null,
    bildUrl: r.fields.BildURL ?? null,
    galerieBilder: r.fields.GalerieBilder?.map((a) => a.url) ?? [],
    status: (r.fields.Status?.toLowerCase() as 'aktiv' | 'archiv') ?? 'aktiv',
    seoTitel: r.fields.SeoTitel ?? null,
    seoBeschreibung: r.fields.SeoBeschreibung ?? null,
  }
}

export async function getAktiveRestaurants(): Promise<Restaurant[]> {
  const records = await listAll<RestaurantFields>(TABLES.Restaurants, {
    filterByFormula: `{Aktiv} = TRUE()`,
    sort: [{ field: 'Name', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    name: r.fields.Name ?? '',
    logoUrl: r.fields.LogoURL ?? null,
    adresse: r.fields.Adresse ?? null,
    plz: r.fields.PLZ ?? null,
    ort: r.fields.Ort ?? null,
    website: r.fields.Website ?? null,
    aktiv: r.fields.Aktiv ?? false,
  }))
}

export async function getAktiveSponsoren(): Promise<Sponsor[]> {
  const records = await listAll<SponsorFields>(TABLES.Sponsoren, {
    filterByFormula: `{Aktiv} = TRUE()`,
    sort: [{ field: 'Name', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    name: r.fields.Name ?? '',
    logoUrl: r.fields.LogoURL ?? null,
    website: r.fields.Website ?? null,
    aktiv: r.fields.Aktiv ?? false,
  }))
}

export async function getAktiveSchauspieler(): Promise<Schauspieler[]> {
  const records = await listAll<SchauspielerFields>(TABLES.Schauspieler, {
    filterByFormula: `{Aktiv} = TRUE()`,
    sort: [{ field: 'Nachname', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    vorname: r.fields.Vorname ?? '',
    nachname: r.fields.Nachname ?? '',
    profilbildUrl: r.fields.ProfilbildURL ?? null,
    bio: r.fields.Bio ?? null,
    rollenBeschreibung: r.fields.RollenBeschreibung ?? null,
    aktiv: r.fields.Aktiv ?? false,
  }))
}

export async function getAktiveFaq(): Promise<FaqItem[]> {
  const records = await listAll<FaqFields>(TABLES.FAQ, {
    filterByFormula: `{Aktiv} = TRUE()`,
    sort: [{ field: 'Reihenfolge', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    frage: r.fields.Frage ?? '',
    antwort: r.fields.Antwort ?? '',
    reihenfolge: r.fields.Reihenfolge ?? 0,
    aktiv: r.fields.Aktiv ?? false,
  }))
}

export async function getPublizierteNews(limit?: number): Promise<NewsArtikel[]> {
  const records = await listAll<NewsFields>(TABLES.News, {
    filterByFormula: `{Status} = "publiziert"`,
    sort: [{ field: 'PubliziertAm', direction: 'desc' }],
    maxRecords: limit,
  })
  return records.map((r) => ({
    id: r.id,
    titel: r.fields.Titel ?? '',
    slug: r.fields.Slug ?? '',
    kurzbeschreibung: r.fields.Kurzbeschreibung ?? null,
    inhalt: r.fields.Inhalt ?? '',
    titelbildUrl: r.fields.TitelbildURL ?? null,
    kategorie: r.fields.Kategorie ?? 'news',
    status: r.fields.Status ?? 'entwurf',
    publiziertAm: r.fields.PubliziertAm ? new Date(r.fields.PubliziertAm) : null,
  }))
}

export async function getAktiveTeamMitglieder(): Promise<TeamMitglied[]> {
  const records = await listAll<TeamFields>(TABLES.Team_Mitglieder, {
    filterByFormula: `{Aktiv} = TRUE()`,
    sort: [{ field: 'Reihenfolge', direction: 'asc' }],
  })
  return records.map((r) => ({
    id: r.id,
    vorname: r.fields.Vorname ?? '',
    nachname: r.fields.Nachname ?? '',
    funktion: r.fields.Funktion ?? null,
    kategorie: r.fields.Kategorie ?? 'organisator',
    bio: r.fields.Bio ?? null,
    fotoUrl: r.fields.FotoURL ?? null,
    reihenfolge: r.fields.Reihenfolge ?? 0,
    aktiv: r.fields.Aktiv ?? false,
  }))
}

/**
 * Key-Value-Lookup für Seiteninhalt (CMS-Zusatz).
 * Gibt eine Map zurück — 1 Airtable-Call, egal wieviele Keys.
 */
export async function getSeiteninhalt(): Promise<Record<string, string>> {
  const records = await listAll<SeiteninhaltFields>(TABLES.Seiteninhalt)
  const result: Record<string, string> = {}
  for (const r of records) {
    const key = r.fields.Key
    if (key) result[key] = r.fields.Value ?? ''
  }
  return result
}

export async function getRechtlicherText(
  key: 'impressum' | 'datenschutz' | 'agb' | 'stornierung',
): Promise<string> {
  const records = await listAll<RechtlicheFields>(TABLES.Rechtliche_Texte, {
    filterByFormula: `{Key} = "${key}"`,
    maxRecords: 1,
  })
  return records[0]?.fields.Inhalt ?? ''
}
