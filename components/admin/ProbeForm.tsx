'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

export type ProbeFormValues = {
  titel: string
  datum: string
  uhrzeit: string
  ort: string
  notizen: string
  stueckId: string
}

export type StueckOption = {
  id: string
  titel: string
}

const DEFAULTS: ProbeFormValues = {
  titel: '',
  datum: '',
  uhrzeit: '19:00',
  ort: '',
  notizen: '',
  stueckId: '',
}

export function ProbeForm({
  mode,
  probeId,
  initial,
  stuecke,
}: {
  mode: 'create' | 'edit'
  probeId?: string
  initial?: Partial<ProbeFormValues>
  stuecke: StueckOption[]
}) {
  const router = useRouter()
  const [values, setValues] = useState<ProbeFormValues>({
    ...DEFAULTS,
    ...initial,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [deleting, setDeleting] = useState(false)

  function set<K extends keyof ProbeFormValues>(
    key: K,
    v: ProbeFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: v }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (values.titel.trim().length < 2) local.titel = 'Titel angeben.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.datum))
      local.datum = 'Datum im Format YYYY-MM-DD.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    const body = {
      titel: values.titel.trim(),
      datum: values.datum,
      uhrzeit: values.uhrzeit || null,
      ort: values.ort || null,
      notizen: values.notizen || null,
      stueckIds: values.stueckId ? [values.stueckId] : [],
    }

    startTransition(async () => {
      try {
        const url =
          mode === 'create'
            ? '/api/admin/proben'
            : `/api/admin/proben/${probeId}`
        const method = mode === 'create' ? 'POST' : 'PATCH'
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
            fields?: FieldErrors
          }
          if (data.fields) setErrors(data.fields)
          setGlobalError(data.error ?? 'Speichern fehlgeschlagen.')
          return
        }
        router.push('/admin/schauspieler/proben')
        router.refresh()
      } catch {
        setGlobalError('Netzwerkfehler.')
      }
    })
  }

  async function handleDelete() {
    if (!probeId) return
    if (!window.confirm('Probe wirklich löschen?')) return
    setDeleting(true)
    setGlobalError(null)
    try {
      const res = await fetch(`/api/admin/proben/${probeId}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        setGlobalError(data.error ?? 'Löschen fehlgeschlagen.')
        return
      }
      router.push('/admin/schauspieler/proben')
      router.refresh()
    } catch {
      setGlobalError('Netzwerkfehler.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 sm:p-8"
    >
      {globalError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {globalError}
        </div>
      ) : null}

      <FormField
        label="Titel"
        htmlFor="p-titel"
        required
        error={errors.titel}
      >
        <Input
          id="p-titel"
          value={values.titel}
          onChange={(e) => set('titel', e.target.value)}
          required
          error={!!errors.titel}
        />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          label="Datum"
          htmlFor="p-datum"
          required
          error={errors.datum}
        >
          <Input
            id="p-datum"
            type="date"
            value={values.datum}
            onChange={(e) => set('datum', e.target.value)}
            required
            error={!!errors.datum}
          />
        </FormField>
        <FormField label="Uhrzeit" htmlFor="p-uhrzeit">
          <Input
            id="p-uhrzeit"
            type="time"
            value={values.uhrzeit}
            onChange={(e) => set('uhrzeit', e.target.value)}
          />
        </FormField>
      </div>

      <FormField label="Ort" htmlFor="p-ort">
        <Input
          id="p-ort"
          value={values.ort}
          onChange={(e) => set('ort', e.target.value)}
          placeholder="z.B. Probebühne Zürich"
        />
      </FormField>

      <FormField
        label="Stück"
        htmlFor="p-stueck"
        hint="Optional — verknüpft die Probe mit einem Stück."
      >
        <select
          id="p-stueck"
          value={values.stueckId}
          onChange={(e) => set('stueckId', e.target.value)}
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <option value="">— kein Stück —</option>
          {stuecke.map((s) => (
            <option key={s.id} value={s.id}>
              {s.titel}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="Notizen"
        htmlFor="p-notizen"
        hint="Wird an alle Beteiligten kommuniziert."
      >
        <textarea
          id="p-notizen"
          value={values.notizen}
          onChange={(e) => set('notizen', e.target.value)}
          rows={5}
          maxLength={2000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button type="submit" disabled={pending} size="lg">
          {pending
            ? 'Wird gespeichert …'
            : mode === 'create'
              ? 'Probe anlegen'
              : 'Speichern'}
        </Button>
        {mode === 'edit' ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || pending}
            className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/10 disabled:opacity-50"
          >
            {deleting ? 'Lösche …' : 'Löschen'}
          </button>
        ) : null}
      </div>
    </form>
  )
}
