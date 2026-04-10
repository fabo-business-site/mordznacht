/**
 * Anfragen-Wrapper: Kontakt, Gruppen und Exklusiv.
 *
 * Schreibt Form-Submissions in die entsprechenden Airtable-Tabellen.
 * Der Versand der Benachrichtigungs-Mails läuft separat über Resend
 * (Schritt 13) — dieser Layer kümmert sich nur um die Persistenz.
 */

import { createOne } from './client'
import { TABLES } from './tables'

// ---------- Kontaktanfragen ----------

export type KontaktBetreff =
  | 'Allgemeine Anfrage'
  | 'Buchungsfrage'
  | 'Gruppen-/Firmenanlass'
  | 'Technisches Problem'
  | 'Presse / Medien'
  | 'Partnerschaft / Sponsoring'
  | 'Sonstiges'

type KontaktFields = {
  Betreff_Kurz?: string
  Anrede?: 'Herr' | 'Frau' | 'Divers'
  Vorname?: string
  Nachname?: string
  Email?: string
  Telefon?: string
  Betreff?: KontaktBetreff
  Nachricht?: string
  Status?: 'neu' | 'in_bearbeitung' | 'beantwortet' | 'geschlossen'
  ErstelltAm?: string
  BeantwortetAm?: string
  Notizen?: string
  IP?: string
}

export async function createKontaktanfrage(input: {
  anrede?: 'Herr' | 'Frau' | 'Divers'
  vorname: string
  nachname: string
  email: string
  telefon?: string
  betreff: KontaktBetreff
  nachricht: string
  ip?: string
}) {
  const label = `${input.vorname} ${input.nachname} — ${input.betreff}`
  return createOne<KontaktFields>(TABLES.Kontaktanfragen, {
    Betreff_Kurz: label,
    Anrede: input.anrede,
    Vorname: input.vorname,
    Nachname: input.nachname,
    Email: input.email,
    Telefon: input.telefon,
    Betreff: input.betreff,
    Nachricht: input.nachricht,
    Status: 'neu',
    ErstelltAm: new Date().toISOString(),
    IP: input.ip,
  })
}

// ---------- Gruppenanfragen ----------

export type GruppenAnlass =
  | 'Firmenanlass / Teambuilding'
  | 'Geburtstag / Jubiläum'
  | 'Vereinsanlass'
  | 'Junggesellinnenabschied'
  | 'Sonstiges'

export type GruppenQuelle =
  | 'Google / Internet'
  | 'Instagram / Facebook'
  | 'Empfehlung'
  | 'Zeitungsartikel'
  | 'War bereits Gast'
  | 'Sonstiges'

type GruppenFields = {
  Label?: string
  Vorname?: string
  Nachname?: string
  Firma?: string
  Email?: string
  Telefon?: string
  Anlass?: GruppenAnlass
  StueckPraeferenz?: string
  ZeitraumVon?: string
  ZeitraumBis?: string
  AnzahlPersonen?: number
  MenuPraeferenzen?: string
  BesondereWuensche?: string
  Quelle?: GruppenQuelle
  Status?: 'neu' | 'in_bearbeitung' | 'bestaetigt' | 'abgelehnt' | 'abgeschlossen'
  ErstelltAm?: string
  Notizen?: string
  AdminNotizen?: string
}

export async function createGruppenanfrage(input: {
  vorname: string
  nachname: string
  firma?: string
  email: string
  telefon: string
  anlass: GruppenAnlass
  stueckPraeferenz?: string
  zeitraumVon?: string
  zeitraumBis?: string
  anzahlPersonen: number
  menuPraeferenzen?: string
  besondereWuensche?: string
  quelle?: GruppenQuelle
}) {
  const label = `${input.vorname} ${input.nachname} — ${input.anlass} (${input.anzahlPersonen} Pers.)`
  return createOne<GruppenFields>(TABLES.Gruppenanfragen, {
    Label: label,
    Vorname: input.vorname,
    Nachname: input.nachname,
    Firma: input.firma,
    Email: input.email,
    Telefon: input.telefon,
    Anlass: input.anlass,
    StueckPraeferenz: input.stueckPraeferenz,
    ZeitraumVon: input.zeitraumVon,
    ZeitraumBis: input.zeitraumBis,
    AnzahlPersonen: input.anzahlPersonen,
    MenuPraeferenzen: input.menuPraeferenzen,
    BesondereWuensche: input.besondereWuensche,
    Quelle: input.quelle,
    Status: 'neu',
    ErstelltAm: new Date().toISOString(),
  })
}

// ---------- Exklusiv-Anfragen ----------

export type ExklusivAnlass =
  | 'Firmenanlass / Teambuilding'
  | 'Geburtstag / Jubiläum'
  | 'Junggesellinnenabschied'
  | 'Weihnachtsfeier'
  | 'Privat-Event'
  | 'Sonstiges'

export type ExklusivBudget =
  | 'Unter CHF 2.000'
  | 'CHF 2.000 – 5.000'
  | 'CHF 5.000 – 10.000'
  | 'Über CHF 10.000'
  | 'Noch nicht definiert'

type ExklusivFields = {
  Label?: string
  Vorname?: string
  Nachname?: string
  Firma?: string
  Email?: string
  Telefon?: string
  Anlass?: ExklusivAnlass
  StueckPraeferenz?: string
  RestaurantPraeferenz?: string
  ZeitraumVon?: string
  ZeitraumBis?: string
  AnzahlGaeste?: number
  Budget?: ExklusivBudget
  BesondereWuensche?: string
  Quelle?: GruppenQuelle
  Status?:
    | 'neu'
    | 'in_bearbeitung'
    | 'offerte_gesendet'
    | 'bestaetigt'
    | 'abgelehnt'
  ErstelltAm?: string
  AdminNotizen?: string
}

export async function createExklusivAnfrage(input: {
  vorname: string
  nachname: string
  firma?: string
  email: string
  telefon: string
  anlass: ExklusivAnlass
  stueckPraeferenz?: string
  restaurantPraeferenz?: string
  zeitraumVon?: string
  zeitraumBis?: string
  anzahlGaeste: number
  budget?: ExklusivBudget
  besondereWuensche?: string
  quelle?: GruppenQuelle
}) {
  const label = `${input.vorname} ${input.nachname} — ${input.anlass} (${input.anzahlGaeste} Gäste)`
  return createOne<ExklusivFields>(TABLES.Exklusiv_Anfragen, {
    Label: label,
    Vorname: input.vorname,
    Nachname: input.nachname,
    Firma: input.firma,
    Email: input.email,
    Telefon: input.telefon,
    Anlass: input.anlass,
    StueckPraeferenz: input.stueckPraeferenz,
    RestaurantPraeferenz: input.restaurantPraeferenz,
    ZeitraumVon: input.zeitraumVon,
    ZeitraumBis: input.zeitraumBis,
    AnzahlGaeste: input.anzahlGaeste,
    Budget: input.budget,
    BesondereWuensche: input.besondereWuensche,
    Quelle: input.quelle,
    Status: 'neu',
    ErstelltAm: new Date().toISOString(),
  })
}
