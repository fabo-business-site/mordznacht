'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

export function UmfrageForm() {
  const router = useRouter()
  const [titel, setTitel] = useState('')
  const [deadline, setDeadline] = useState('')
  const [neuerDatum, setNeuerDatum] = useState('')
  const [daten, setDaten] = useState<string[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function addDatum() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(neuerDatum)) {
      setErrors({ neuerDatum: 'Datum im Format YYYY-MM-DD.' })
      return
    }
    if (daten.includes(neuerDatum)) {
      setErrors({ neuerDatum: 'Datum bereits hinzugefügt.' })
      return
    }
    setErrors({})
    setDaten(
      [...daten, neuerDatum].sort((a, b) => a.localeCompare(b)),
    )
    setNeuerDatum('')
  }

  function removeDatum(d: string) {
    setDaten(daten.filter((x) => x !== d))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (titel.trim().length < 3) local.titel = 'Titel angeben.'
    if (daten.length === 0) local.daten = 'Mindestens ein Datum angeben.'
    if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline))
      local.deadline = 'Deadline im Format YYYY-MM-DD.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/umfragen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            titel: titel.trim(),
            daten,
            deadline: deadline || null,
          }),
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
        router.push('/admin/schauspieler/umfragen')
        router.refresh()
      } catch {
        setGlobalError('Netzwerkfehler.')
      }
    })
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
        htmlFor="u-titel"
        required
        error={errors.titel}
      >
        <Input
          id="u-titel"
          value={titel}
          onChange={(e) => setTitel(e.target.value)}
          required
          error={!!errors.titel}
          placeholder="z.B. Verfügbarkeit Herbst-Spielplan"
        />
      </FormField>

      <FormField
        label="Deadline für Antworten"
        htmlFor="u-deadline"
        error={errors.deadline}
      >
        <Input
          id="u-deadline"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          error={!!errors.deadline}
        />
      </FormField>

      <fieldset className="flex flex-col gap-3 rounded-sm border border-bordeaux-light/15 p-4">
        <legend className="px-2 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          Datums-Vorschläge
        </legend>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="date"
            value={neuerDatum}
            onChange={(e) => setNeuerDatum(e.target.value)}
            className="flex-1 min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
          />
          <button
            type="button"
            onClick={addDatum}
            className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/40 bg-gold/10 px-5 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:bg-gold/20"
          >
            Hinzufügen
          </button>
        </div>
        {errors.neuerDatum ? (
          <p className="font-sans text-xs text-bordeaux-light">
            {errors.neuerDatum}
          </p>
        ) : null}
        {errors.daten ? (
          <p className="font-sans text-xs text-bordeaux-light">
            {errors.daten}
          </p>
        ) : null}
        {daten.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {daten.map((d) => (
              <li
                key={d}
                className="inline-flex items-center gap-2 rounded-sm border border-bordeaux-light/30 bg-gold/5 px-3 py-1 font-sans text-xs text-foreground"
              >
                <span>{d}</span>
                <button
                  type="button"
                  onClick={() => removeDatum(d)}
                  className="text-bordeaux-light hover:underline"
                  aria-label={`${d} entfernen`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-sans text-xs text-foreground/50">
            Noch keine Datums-Vorschläge.
          </p>
        )}
      </fieldset>

      <Button type="submit" disabled={pending} size="lg">
        {pending ? 'Wird gespeichert …' : 'Umfrage anlegen'}
      </Button>
    </form>
  )
}
