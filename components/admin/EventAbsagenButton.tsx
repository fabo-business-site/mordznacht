'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type Props = {
  eventId: string
  eventName: string
}

/**
 * "Event absagen"-Flow für die Admin-Event-Detailseite.
 *
 * Zwei-Stufen-Bestätigung: erst Klick zeigt Inline-Confirm mit Pflicht-Grund
 * (>=10 Zeichen), dann zweiter Klick führt POST /api/admin/events/[id]/absagen
 * aus. Der Server stellt jede betroffene Buchung auf "Storniert", schickt die
 * Event-abgesagt-Mail und setzt den Event-Status auf "Abgesagt".
 */
export function EventAbsagenButton({ eventId, eventName }: Props) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [grund, setGrund] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{
    storniert: number
    benachrichtigt: number
  } | null>(null)
  const [pending, startTransition] = useTransition()

  function handleSubmit() {
    setError(null)
    if (grund.trim().length < 10) {
      setError('Bitte gib einen kurzen Grund an (mindestens 10 Zeichen).')
      return
    }
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/events/${eventId}/absagen`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grund: grund.trim() }),
        })
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean
          error?: string
          storniert?: number
          benachrichtigt?: number
        }
        if (!res.ok || !data.ok) {
          setError(data.error ?? 'Absage fehlgeschlagen.')
          return
        }
        setSuccess({
          storniert: data.storniert ?? 0,
          benachrichtigt: data.benachrichtigt ?? 0,
        })
        router.refresh()
      } catch {
        setError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
  }

  if (success) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 font-sans text-sm text-foreground/85"
      >
        <strong className="text-emerald-400">Event abgesagt.</strong>{' '}
        {success.storniert} Buchung(en) storniert,{' '}
        {success.benachrichtigt} Käufer per Mail benachrichtigt.
      </div>
    )
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 px-5 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/20"
      >
        Event absagen
      </button>
    )
  }

  return (
    <div className="rounded-2xl border border-bordeaux-light/40 bg-bordeaux/10 p-6">
      <p className="font-sans text-sm text-foreground/85">
        <strong>Achtung — irreversibel.</strong> Wenn du{' '}
        <span className="text-bordeaux-light">{eventName}</span> absagst:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 font-sans text-sm text-foreground/75">
        <li>Alle bezahlten Buchungen werden auf <em>Storniert</em> gesetzt.</li>
        <li>
          Jeder Käufer erhält eine Mail mit Entschuldigung und Hinweis auf
          volle Rückerstattung (Stripe automatisch, LLB manuell).
        </li>
        <li>Der Event-Status wechselt auf <em>Abgesagt</em>.</li>
      </ul>

      <label className="mt-4 block">
        <span className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          Grund (intern + in der Mail)
        </span>
        <textarea
          value={grund}
          onChange={(e) => setGrund(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="z.B. Mindestbelegung nicht erreicht."
          className="mt-2 w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-bordeaux-light"
        />
      </label>

      {error ? (
        <div className="mt-3 font-sans text-sm text-bordeaux-light">{error}</div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={pending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/60 bg-bordeaux/30 px-5 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/50 disabled:opacity-50"
        >
          {pending ? 'Wird abgesagt …' : 'Ja, jetzt absagen'}
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false)
            setGrund('')
            setError(null)
          }}
          disabled={pending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/30 px-5 font-sans text-xs uppercase tracking-[0.2em] text-foreground/70 transition-colors hover:bg-bordeaux-light/10"
        >
          Abbrechen
        </button>
      </div>
    </div>
  )
}
