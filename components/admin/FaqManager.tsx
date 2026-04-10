'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { CmsFaq } from '@/lib/airtable/cms'

type Draft = {
  id: string | null // null = new, unsaved
  frage: string
  antwort: string
  reihenfolge: number
  aktiv: boolean
  dirty: boolean
}

function fromServer(f: CmsFaq): Draft {
  return { ...f, dirty: false }
}

export function FaqManager({ initial }: { initial: CmsFaq[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [items, setItems] = useState<Draft[]>(initial.map(fromServer))
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function updateItem(idx: number, patch: Partial<Draft>) {
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, ...patch, dirty: true } : it,
      ),
    )
  }

  function addNew() {
    const nextOrder =
      items.reduce((max, it) => Math.max(max, it.reihenfolge), 0) + 10
    setItems((prev) => [
      ...prev,
      {
        id: null,
        frage: '',
        antwort: '',
        reihenfolge: nextOrder,
        aktiv: true,
        dirty: true,
      },
    ])
  }

  async function saveItem(idx: number) {
    const item = items[idx]
    if (!item) return
    setError(null)
    setStatus(null)
    if (!item.frage.trim() || !item.antwort.trim()) {
      setError('Frage und Antwort sind Pflicht.')
      return
    }
    const body = {
      frage: item.frage.trim(),
      antwort: item.antwort.trim(),
      reihenfolge: Number.isFinite(item.reihenfolge) ? item.reihenfolge : 0,
      aktiv: item.aktiv,
    }
    startTransition(async () => {
      try {
        const res = await fetch(
          item.id ? `/api/admin/cms/faq/${item.id}` : '/api/admin/cms/faq',
          {
            method: item.id ? 'PATCH' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          },
        )
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
          faq?: CmsFaq
        }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          return
        }
        if (data.faq) {
          setItems((prev) =>
            prev.map((it, i) => (i === idx ? fromServer(data.faq!) : it)),
          )
        }
        setStatus('Gespeichert.')
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  async function deleteItem(idx: number) {
    const item = items[idx]
    if (!item) return
    if (!item.id) {
      // unsaved new row — just drop
      setItems((prev) => prev.filter((_, i) => i !== idx))
      return
    }
    if (!window.confirm('Diese FAQ wirklich löschen?')) return
    setError(null)
    setStatus(null)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/cms/faq/${item.id}`, {
          method: 'DELETE',
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          setError(data.error ?? 'Löschen fehlgeschlagen.')
          return
        }
        setItems((prev) => prev.filter((_, i) => i !== idx))
        setStatus('Gelöscht.')
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {items.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine FAQ-Einträge.
        </p>
      ) : null}

      {items.map((item, idx) => (
        <div
          key={item.id ?? `new-${idx}`}
          className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4"
        >
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input
              type="text"
              placeholder="Frage"
              value={item.frage}
              onChange={(e) => updateItem(idx, { frage: e.target.value })}
              className={inputClass}
            />
            <input
              type="number"
              min={0}
              step={1}
              value={item.reihenfolge}
              onChange={(e) =>
                updateItem(idx, {
                  reihenfolge: Number.parseInt(e.target.value, 10) || 0,
                })
              }
              className={`${inputClass} w-24 text-center font-mono`}
              title="Reihenfolge"
            />
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={item.aktiv}
                onChange={(e) => updateItem(idx, { aktiv: e.target.checked })}
                className="h-4 w-4 accent-gold"
              />
              Aktiv
            </label>
          </div>
          <textarea
            rows={3}
            placeholder="Antwort"
            value={item.antwort}
            onChange={(e) => updateItem(idx, { antwort: e.target.value })}
            className={inputClass}
          />
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="font-sans text-xs text-foreground/40">
              {item.id ? 'Gespeichert' : 'Neu (noch nicht gespeichert)'}
              {item.dirty && item.id ? ' · geändert' : ''}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => deleteItem(idx)}
                disabled={pending}
                className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 px-3 py-1.5 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-bordeaux/20 disabled:opacity-50"
              >
                Löschen
              </button>
              <button
                type="button"
                onClick={() => saveItem(idx)}
                disabled={pending || (!item.dirty && Boolean(item.id))}
                className="rounded-sm border border-bordeaux-light/50 bg-gold/10 px-3 py-1.5 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20 disabled:opacity-50"
              >
                Speichern
              </button>
            </div>
          </div>
        </div>
      ))}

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
          onClick={addNew}
          className="rounded-sm border border-bordeaux-light/40 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/10"
        >
          + Neue Frage
        </button>
      </div>
    </div>
  )
}

const inputClass =
  'w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none'
