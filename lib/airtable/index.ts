/**
 * Airtable-Layer — zentraler Export.
 *
 * Nur von server-seitigem Code importieren (Server Components, API-Routes,
 * Server Actions). Der Airtable-Token darf niemals in ein Client-Bundle
 * gelangen.
 */

export { TABLES } from './tables'
export type { TableKey } from './tables'
export {
  AirtableError,
  listAll,
  findOne,
  getById,
  createOne,
  createMany,
  updateOne,
  deleteOne,
  eq,
} from './client'
export type { AirtableRecord, ListOptions } from './client'
export * from './content'
export * from './users'
export * from './einstellungen'
export * from './warteliste'
export * from './newsletter'
export * from './anfragen'
export * from './bewertungen'
export * from './events'
export * from './gutscheine'
export * from './buchungen'
export * from './tickets'
// Hinweis: './schauspieler', './proben', './umfragen' werden NICHT hier
// re-exportiert — './content' exportiert bereits einen öffentlichen
// `Schauspieler`-Typ für die Team-Seite, und die Admin-Module sollen
// bewusst direkt aus ihrem Dateipfad importiert werden, um Kollisionen
// und versehentliche Browser-Bundles zu vermeiden.
