'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export function CloseUmfrageButton({ umfrageId }: { umfrageId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleClose() {
    if (
      !window.confirm(
        'Umfrage schliessen? Schauspieler können danach keine Antworten mehr abgeben.',
      )
    )
      return
    setError(null)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/umfragen/${umfrageId}/schliessen`, {
          method: 'POST',
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          setError(data.error ?? 'Schliessen fehlgeschlagen.')
          return
        }
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  return (
    <div className="flex flex-col gap-2">
      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {error}
        </div>
      ) : null}
      <button
        type="button"
        onClick={handleClose}
        disabled={pending}
        className="inline-flex min-h-[48px] w-fit items-center justify-center rounded-sm border border-bordeaux-light/40 bg-gold/10 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light hover:bg-gold/20 disabled:opacity-50"
      >
        {pending ? 'Wird geschlossen …' : 'Umfrage schliessen'}
      </button>
    </div>
  )
}
