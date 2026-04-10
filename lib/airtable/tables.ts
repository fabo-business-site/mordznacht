/**
 * Alle Tabellen-IDs der Mord'Z'Nacht Airtable-Base.
 *
 * Generiert am Schritt 7 aus dem Live-Schema von appOdyON0riixfm8C.
 * IDs sind stabil und überleben Tabellen-Umbenennungen — in Code IMMER
 * über diese Constants referenzieren, nie über Tabellen-Namen.
 *
 * Wenn du das Schema ändern willst: scripts/airtable-setup.mjs + neu laden
 * über scripts/.schema.json.
 */

export const TABLES = {
  Events: 'tblxA0kmyY3k2iDpn',
  Users: 'tblGdX64GergUOKVa',
  Buchungen: 'tblfNE9d5zAWoo8X8',
  Gutscheine: 'tblxupVu8diuvYQAo',
  Tickets: 'tblaC3XifB3F9kyK1',
  Stuecke: 'tblaZtIaJrJPCNZic',
  Rollen_im_Stueck: 'tbls71sI3EH5A5Rvk',
  Restaurants: 'tblw6ip6XyKc0saSQ',
  Sponsoren: 'tblOnZeIn7ZoySG3H',
  Schauspieler: 'tblQpm3iHyXN3qCXB',
  Verfuegbarkeits_Umfragen: 'tblv0XeRZ8FGwBrAT',
  Verfuegbarkeits_Antworten: 'tblloLzkDNVoN8Qzh',
  Proben: 'tblg8i0xtPYfnLuQY',
  Proben_Dokumente: 'tblNkQyLrAypJHQY6',
  Proben_Bestaetigung: 'tbllnUEkJfafbXtOY',
  Event_Besetzung: 'tblMtNkRt3o4jeX1v',
  Einnahmen: 'tblbp2puWMXcddV7V',
  Ausgaben: 'tblpPhAtgizk4Rmyn',
  Ausgaben_Kategorien: 'tblL1PAwBtOUYnwuO',
  News: 'tblBIIDnXvyE2BSJq',
  Seiteninhalt: 'tblsreK43DXCKm1qd',
  Team_Mitglieder: 'tblcOIcGw8HRrxYMb',
  FAQ: 'tbll4NoHGqCr7IBLp',
  Rechtliche_Texte: 'tbltttcs0NTp36oLX',
  Newsletter: 'tbliijSCdg2BrqyCF',
  Produkte: 'tbl48wbfTF1Mdgr7d',
  Bestellungen: 'tbltUzsC08PxzfiwA',
  // Schema v2 — Storno/Umbuchung + Kapazität/Warteliste + Scanner
  Einstellungen: 'tbliFxXH2Y1sok84b',
  Warteliste: 'tbleFqAi7zCefj9Ow',
  // Schema v3 — Newsletter-Import-Historie
  Newsletter_Imports: 'tbl1gMGsYdbdZyWFR',
  // Schema v4 — Kontakt/Gruppen/Exklusiv + Bewertungen
  Kontaktanfragen: 'tblcBLsLEpHofmCWT',
  Gruppenanfragen: 'tblSJxXrKSu2qYAD8',
  Exklusiv_Anfragen: 'tblGsouLPSBUfGj1p',
  Bewertungen: 'tblVpUerXs7ib5uEv',
  // Legacy — nicht mehr verwenden
  Kunden_legacy_DELETE_ME: 'tblFuAzEcSJRozgEn',
} as const

export type TableKey = keyof typeof TABLES
