/**
 * Shared helpers for Airtable query safety.
 */

const RECORD_ID_RE = /^rec[A-Za-z0-9]{14}$/

/**
 * Validates and escapes a value for use inside Airtable `filterByFormula`.
 *
 * - Record IDs are validated against the canonical pattern (`rec` + 14 alphanums).
 * - Double quotes are escaped so they cannot break out of a formula string literal.
 *
 * Throws if the value looks like a record ID but doesn't match the pattern.
 */
export function escapeAirtableValue(val: string): string {
  if (val.startsWith('rec') && !RECORD_ID_RE.test(val)) {
    throw new Error(`Invalid Airtable record ID: ${val}`)
  }
  return val.replace(/"/g, '\\"')
}
