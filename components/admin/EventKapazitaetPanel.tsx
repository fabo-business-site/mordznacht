import type { EventStatus } from '@/lib/airtable/events'

type Props = {
  kontingentGesamt: number
  kontingentVerfuegbar: number
  mindestBelegung: number
  status: EventStatus
  datum: Date | null
}

/**
 * Server-Component: zeigt Fortschrittsbalken (verkaufte Tickets / Gesamt)
 * + Mindestbelegung-Status. Wird auf der Admin-Event-Detail-Seite oberhalb
 * des Bearbeiten-Formulars angezeigt.
 */
export function EventKapazitaetPanel({
  kontingentGesamt,
  kontingentVerfuegbar,
  mindestBelegung,
  status,
  datum,
}: Props) {
  const verkauft = Math.max(0, kontingentGesamt - kontingentVerfuegbar)
  const prozent =
    kontingentGesamt > 0
      ? Math.min(100, Math.round((verkauft / kontingentGesamt) * 100))
      : 0
  const mindestErreicht = mindestBelegung === 0 || verkauft >= mindestBelegung
  const fehlend = Math.max(0, mindestBelegung - verkauft)

  const tageBis = datum
    ? Math.ceil((datum.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null

  const gefaehrdet =
    !mindestErreicht &&
    tageBis !== null &&
    tageBis >= 0 &&
    tageBis <= 14 &&
    status !== 'Abgesagt' &&
    status !== 'Archiv'

  return (
    <section
      aria-labelledby="kapazitaet-heading"
      className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2
          id="kapazitaet-heading"
          className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light"
        >
          Kapazität
        </h2>
        <p className="font-sans text-xs text-foreground/60">
          {tageBis !== null
            ? tageBis < 0
              ? 'Event liegt in der Vergangenheit'
              : tageBis === 0
                ? 'Heute'
                : tageBis === 1
                  ? 'Morgen'
                  : `Noch ${tageBis} Tage`
            : 'Datum offen'}
        </p>
      </div>

      <div className="mt-4 flex items-baseline gap-3">
        <span className="font-serif text-3xl text-foreground">
          {verkauft}
        </span>
        <span className="font-sans text-sm text-foreground/60">
          / {kontingentGesamt} Plätze verkauft
        </span>
        <span className="ml-auto font-sans text-sm text-foreground/60">
          {prozent}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={prozent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-bordeaux-light/10"
      >
        <div
          className={`h-full transition-all ${
            mindestErreicht ? 'bg-emerald-500/80' : 'bg-bordeaux'
          }`}
          style={{ width: `${prozent}%` }}
        />
      </div>

      {mindestBelegung > 0 ? (
        <p className="mt-4 font-sans text-sm">
          <span className="text-foreground/60">Minimum: </span>
          <span className="text-foreground">{mindestBelegung}</span>
          {' — '}
          {mindestErreicht ? (
            <span className="text-emerald-400">✓ erreicht</span>
          ) : (
            <span className="text-bordeaux-light">
              ✗ noch {fehlend} Ticket{fehlend === 1 ? '' : 's'} nötig
            </span>
          )}
        </p>
      ) : (
        <p className="mt-4 font-sans text-sm text-foreground/50">
          Keine Mindestbelegung gesetzt.
        </p>
      )}

      {gefaehrdet ? (
        <div
          role="alert"
          className="mt-5 rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          <strong>Event gefährdet</strong> — Mindestbelegung in {tageBis} Tagen
          noch nicht erreicht. Du kannst weiter warten oder den Event jetzt
          absagen (alle Käufer erhalten automatisch eine volle Rückerstattung
          ohne Gebühren).
        </div>
      ) : null}
    </section>
  )
}
