'use client'

import { useState, useTransition } from 'react'

type DatumOption = { iso: string; label: string }

type Props = {
  umfrageId: string
  titel: string
  daten: DatumOption[]
  deadline: string | null
  initialAnswers: Record<string, boolean>
}

type Status = 'idle' | 'saving' | 'saved' | 'error'

/**
 * Pro Umfrage eine Karte mit je einer 3-Wege-Toggle pro Datum
 * (Verfügbar / Verhindert / Noch offen). Speichert per PATCH sofort
 * beim Klick.
 */
export function VerfuegbarkeitForm({
  umfrageId,
  titel,
  daten,
  deadline,
  initialAnswers,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, boolean | undefined>>(
    initialAnswers,
  )
  const [statusMap, setStatusMap] = useState<Record<string, Status>>({})
  const [, startTransition] = useTransition()

  function save(datum: string, verfuegbar: boolean) {
    setAnswers((prev) => ({ ...prev, [datum]: verfuegbar }))
    setStatusMap((prev) => ({ ...prev, [datum]: 'saving' }))
    startTransition(async () => {
      try {
        const res = await fetch('/api/schauspieler/verfuegbarkeit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ umfrageId, datum, verfuegbar }),
        })
        if (!res.ok) {
          setStatusMap((prev) => ({ ...prev, [datum]: 'error' }))
          return
        }
        setStatusMap((prev) => ({ ...prev, [datum]: 'saved' }))
        // Status nach 1.5s wieder zurücksetzen
        setTimeout(() => {
          setStatusMap((prev) => {
            if (prev[datum] !== 'saved') return prev
            const next = { ...prev }
            delete next[datum]
            return next
          })
        }, 1500)
      } catch {
        setStatusMap((prev) => ({ ...prev, [datum]: 'error' }))
      }
    })
  }

  return (
    <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
      <div className="mb-4 flex flex-col gap-1">
        <h2 className="font-display text-xl text-foreground">{titel}</h2>
        {deadline ? (
          <span className="font-sans text-xs text-foreground/50">
            Deadline: {deadline}
          </span>
        ) : null}
      </div>

      <ul className="flex flex-col gap-2">
        {daten.map((d) => {
          const current = answers[d.iso]
          const status = statusMap[d.iso]
          return (
            <li
              key={d.iso}
              className="flex flex-col gap-2 rounded-sm border border-bordeaux-light/10 bg-[#141414] px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="font-mono text-sm text-foreground">{d.label}</div>
              <div className="flex items-center gap-2">
                <ToggleButton
                  active={current === true}
                  tone="ok"
                  onClick={() => save(d.iso, true)}
                >
                  ✓ Kann
                </ToggleButton>
                <ToggleButton
                  active={current === false}
                  tone="bad"
                  onClick={() => save(d.iso, false)}
                >
                  ✗ Kann nicht
                </ToggleButton>
                <StatusIndicator status={status} />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ToggleButton({
  active,
  tone,
  onClick,
  children,
}: {
  active: boolean
  tone: 'ok' | 'bad'
  onClick: () => void
  children: React.ReactNode
}) {
  const base =
    'rounded-sm border px-3 py-1 font-sans text-xs uppercase tracking-wider transition'
  const toneClasses =
    tone === 'ok'
      ? active
        ? 'border-green-500/60 bg-green-900/30 text-green-200'
        : 'border-bordeaux-light/20 text-foreground/70 hover:border-green-500/40 hover:text-green-200'
      : active
        ? 'border-bordeaux-light/60 bg-bordeaux/20 text-bordeaux-light'
        : 'border-bordeaux-light/20 text-foreground/70 hover:border-bordeaux-light/40 hover:text-bordeaux-light'
  return (
    <button type="button" onClick={onClick} className={`${base} ${toneClasses}`}>
      {children}
    </button>
  )
}

function StatusIndicator({ status }: { status?: Status }) {
  if (!status) return <span className="w-5" />
  if (status === 'saving')
    return <span className="font-sans text-xs text-foreground/50">…</span>
  if (status === 'saved')
    return <span className="font-sans text-xs text-green-300">✓</span>
  return <span className="font-sans text-xs text-bordeaux-light">!</span>
}
