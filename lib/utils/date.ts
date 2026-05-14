/**
 * Shared date formatting utilities.
 */

/**
 * Formats a Date into a human-readable German (de-CH) string with weekday,
 * day, month, and year in the Europe/Zurich timezone. Falls back to ISO date
 * on formatter errors.
 */
export function formatDatum(datum: Date | null): string | null {
  if (!datum) return null
  try {
    return new Intl.DateTimeFormat('de-CH', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Zurich',
    }).format(datum)
  } catch {
    return datum.toISOString().slice(0, 10)
  }
}
