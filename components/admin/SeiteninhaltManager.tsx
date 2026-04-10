'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { CmsSeiteninhalt } from '@/lib/airtable/cms'

type Props = {
  initial: CmsSeiteninhalt[]
}

export function SeiteninhaltManager({ initial }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {}
    for (const e of initial) map[e.key] = e.value
    return map
  })
  const [newKey, setNewKey] = useState('')
  const [newValue, setNewValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  const initialMap = (() => {
    const map: Record<string, string> = {}
    for (const e of initial) map[e.key] = e.value
    return map
  })()

  function setValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSaveAll() {
    setError(null)
    setStatus(null)
    const changed: Record<string, string> = {}
    for (const [key, value] of Object.entries(values)) {
      if (initialMap[key] !== value) changed[key] = value
    }
    if (Object.keys(changed).length === 0) {
      setStatus('Keine Änderungen.')
      return
    }
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/cms/seiteninhalt', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: changed }),
        })
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          return
        }
        setStatus(`${Object.keys(changed).length} Eintrag/Einträge gespeichert.`)
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  function handleAddNew() {
    const key = newKey.trim()
    if (!key) {
      setError('Key darf nicht leer sein.')
      return
    }
    if (key in values) {
      setError(`Key „${key}" existiert bereits.`)
      return
    }
    setError(null)
    setValues((prev) => ({ ...prev, [key]: newValue }))
    setNewKey('')
    setNewValue('')
  }

  const sortedKeys = Object.keys(values).sort()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4">
        {sortedKeys.length === 0 ? (
          <p className="font-sans text-sm text-foreground/60">
            Noch keine Einträge.
          </p>
        ) : (
          sortedKeys.map((key) => (
            <div key={key} className="flex flex-col gap-1">
              <label
                htmlFor={`seiteninhalt-${key}`}
                className="flex items-center justify-between font-mono text-xs text-foreground/60"
              >
                <span>{key}</span>
                {initialMap[key] !== values[key] ? (
                  <span className="text-bordeaux-light">• geändert</span>
                ) : null}
              </label>
              <textarea
                id={`seiteninhalt-${key}`}
                rows={2}
                value={values[key] ?? ''}
                onChange={(e) => setValue(key, e.target.value)}
                className={inputClass}
              />
            </div>
          ))
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-bordeaux-light/10 bg-[#0c0c0c] p-4">
        <h3 className="font-sans text-xs uppercase tracking-wider text-foreground/60">
          Neuen Key anlegen
        </h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            placeholder="key (z.B. hero_claim)"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className={`${inputClass} font-mono sm:max-w-xs`}
          />
          <input
            type="text"
            placeholder="value"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            className={inputClass}
          />
          <button
            type="button"
            onClick={handleAddNew}
            className="shrink-0 rounded-sm border border-bordeaux-light/40 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/10"
          >
            Hinzufügen
          </button>
        </div>
        <p className="font-sans text-xs text-foreground/40">
          Wird erst mit „Alle speichern" persistiert.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {error}
        </div>
      ) : null}
      {status ? (
        <div className="rounded-sm border border-green-600/40 bg-green-900/20 p-3 font-sans text-sm text-green-300">
          {status}
        </div>
      ) : null}

      <div>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={pending}
          className="rounded-sm border border-bordeaux-light/50 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20 disabled:opacity-50"
        >
          {pending ? 'Speichert …' : 'Alle Änderungen speichern'}
        </button>
      </div>
    </div>
  )
}

const inputClass =
  'w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none'
