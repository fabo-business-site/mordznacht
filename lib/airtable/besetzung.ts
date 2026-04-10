/**
 * Event_Besetzung-Wrapper.
 *
 * Tabelle: Event_Besetzung. Verlinkt Schauspieler → Rolle_im_Stueck → Event.
 * Wird gepflegt vom Admin (Casting) und gelesen im Schauspieler-Dashboard
 * ("Meine Events").
 */

import { listAll } from './client'
import { TABLES } from './tables'

export type Besetzung = {
  id: string
  label: string | null
  notizen: string | null
  eventIds: string[]
  rolleIds: string[]
  schauspielerIds: string[]
}

type BesetzungFields = {
  Label?: string
  Notizen?: string
  Event?: string[]
  Rolle?: string[]
  Schauspieler?: string[]
}

function rowToBesetzung(r: {
  id: string
  fields: BesetzungFields
}): Besetzung {
  return {
    id: r.id,
    label: r.fields.Label ?? null,
    notizen: r.fields.Notizen ?? null,
    eventIds: r.fields.Event ?? [],
    rolleIds: r.fields.Rolle ?? [],
    schauspielerIds: r.fields.Schauspieler ?? [],
  }
}

/**
 * Alle Besetzungen eines Schauspielers — für "Meine Events" im Dashboard.
 */
export async function getBesetzungenFuerSchauspieler(
  schauspielerId: string,
): Promise<Besetzung[]> {
  const records = await listAll<BesetzungFields>(TABLES.Event_Besetzung, {
    filterByFormula: `FIND("${schauspielerId}", ARRAYJOIN({Schauspieler})) > 0`,
  })
  return records.map(rowToBesetzung)
}
