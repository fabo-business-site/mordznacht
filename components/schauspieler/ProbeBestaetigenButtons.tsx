'use client'

import { useState, useTransition } from 'react'

type Status = 'dabei' | 'verhindert' | null

type Props = {
  probeId: string
  initialStatus: Status
}

/**
 * Zwei-Knopf-Toggle zur Probe-Bestätigung. Speichert per API-Route sofort.
 */
export function ProbeBestaetigenButtons({ probeId, initialStatus }: Props) {
  const [status, setStatus] = useState<Status>(initialStatus)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function save(next: 'dabei' | 'verhindert') {
    setError(null)
    setSaved(false)
    setStatus(next)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/schauspieler/proben/${probeId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: next }),
        })
        if (!res.ok) {
          setError('Fehler beim Speichern.')
          return
        }
        setSaved(true)
        setTimeout(() => setSaved(false), 1500)
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => save('dabei')}
          disabled={pending}
          className={`rounded-sm border px-3 py-1 font-sans text-xs uppercase tracking-wider transition ${
            status === 'dabei'
              ? 'border-green-500/60 bg-green-900/30 text-green-200'
              : 'border-bordeaux-light/20 text-foreground/70 hover:border-green-500/40 hover:text-green-200'
          }`}
        >
          ✓ Dabei
        </button>
        <button
          type="button"
          onClick={() => save('verhindert')}
          disabled={pending}
          className={`rounded-sm border px-3 py-1 font-sans text-xs uppercase tracking-wider transition ${
            status === 'verhindert'
              ? 'border-bordeaux-light/60 bg-bordeaux/20 text-bordeaux-light'
              : 'border-bordeaux-light/20 text-foreground/70 hover:border-bordeaux-light/40 hover:text-bordeaux-light'
          }`}
        >
          ✗ Verhindert
        </button>
      </div>
      {error ? (
        <span className="font-sans text-xs text-bordeaux-light">{error}</span>
      ) : saved ? (
        <span className="font-sans text-xs text-green-300">Gespeichert</span>
      ) : null}
    </div>
  )
}
