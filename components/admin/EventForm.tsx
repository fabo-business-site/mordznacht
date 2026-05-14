'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

export type EventFormValues = {
  name: string
  datum: string // YYYY-MM-DD
  uhrzeit: string
  einlass: string
  preisProPerson: number
  kontingentGesamt: number
  kontingentVerfuegbar: number
  mindestBelegung: number
  status: 'Aktiv' | 'Ausverkauft' | 'Gefaehrdet' | 'Abgesagt' | 'Archiv'
  schiffEvent: boolean
  stornofristStunden: number | null
  notizen: string
  restaurantId: string | null
}

export type RestaurantOption = {
  id: string
  name: string
  ort: string | null
}

export type EventFormProps = {
  mode: 'create' | 'edit'
  eventId?: string
  initial?: Partial<EventFormValues>
  /** Liste der aktiven Restaurants als Dropdown-Optionen. */
  restaurants: RestaurantOption[]
}

const STATUS_OPTIONS: EventFormValues['status'][] = [
  'Aktiv',
  'Ausverkauft',
  'Gefaehrdet',
  'Abgesagt',
  'Archiv',
]

const DEFAULTS: EventFormValues = {
  name: '',
  datum: '',
  uhrzeit: '19:00',
  einlass: '18:30',
  preisProPerson: 135,
  kontingentGesamt: 50,
  kontingentVerfuegbar: 50,
  mindestBelegung: 20,
  status: 'Aktiv',
  schiffEvent: false,
  stornofristStunden: 48,
  notizen: '',
  restaurantId: null,
}

export function EventForm({
  mode,
  eventId,
  initial,
  restaurants,
}: EventFormProps) {
  const router = useRouter()
  const [values, setValues] = useState<EventFormValues>({
    ...DEFAULTS,
    ...initial,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [archiving, setArchiving] = useState(false)

  function set<K extends keyof EventFormValues>(
    key: K,
    v: EventFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: v }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (values.name.trim().length < 2) local.name = 'Name angeben.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.datum))
      local.datum = 'Datum im Format YYYY-MM-DD.'
    if (values.preisProPerson < 0) local.preisProPerson = 'Muss ≥ 0 sein.'
    if (values.kontingentGesamt < 0)
      local.kontingentGesamt = 'Muss ≥ 0 sein.'
    if (values.kontingentVerfuegbar < 0)
      local.kontingentVerfuegbar = 'Muss ≥ 0 sein.'
    if (values.kontingentVerfuegbar > values.kontingentGesamt)
      local.kontingentVerfuegbar = 'Darf Gesamt-Kontingent nicht übersteigen.'
    if (values.mindestBelegung < 0)
      local.mindestBelegung = 'Muss ≥ 0 sein.'
    if (values.mindestBelegung > values.kontingentGesamt)
      local.mindestBelegung = 'Darf Gesamt-Kontingent nicht übersteigen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    const body = {
      name: values.name.trim(),
      datum: values.datum,
      uhrzeit: values.uhrzeit || null,
      einlass: values.einlass || null,
      preisProPerson: values.preisProPerson,
      kontingentGesamt: values.kontingentGesamt,
      kontingentVerfuegbar: values.kontingentVerfuegbar,
      mindestBelegung: values.mindestBelegung,
      status: values.status,
      schiffEvent: values.schiffEvent,
      stornofristStunden: values.stornofristStunden ?? null,
      notizen: values.notizen || null,
      restaurantId: values.restaurantId,
    }

    startTransition(async () => {
      try {
        const url =
          mode === 'create'
            ? '/api/admin/events'
            : `/api/admin/events/${eventId}`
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
        router.push('/admin/events')
        router.refresh()
      } catch {
        setGlobalError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
  }

  async function handleArchive() {
    if (!eventId) return
    if (
      !window.confirm(
        'Event wirklich archivieren? Bestehende Buchungen bleiben erhalten.',
      )
    )
      return
    setArchiving(true)
    setGlobalError(null)
    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
        }
        setGlobalError(data.error ?? 'Archivieren fehlgeschlagen.')
        return
      }
      router.push('/admin/events')
      router.refresh()
    } catch {
      setGlobalError('Netzwerkfehler beim Archivieren.')
    } finally {
      setArchiving(false)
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
        label="Event-Name"
        htmlFor="e-name"
        required
        error={errors.name}
        hint="Wird intern und auf Tickets angezeigt."
      >
        <Input
          id="e-name"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          required
          error={!!errors.name}
        />
      </FormField>

      <FormField
        label="Restaurant"
        htmlFor="e-restaurant"
        hint={
          restaurants.length === 0
            ? 'Noch keine Restaurants vorhanden — bitte zuerst unter "Restaurants" anlegen.'
            : 'Wähle ein bestehendes Restaurant oder lege ein neues unter "Restaurants" an.'
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            id="e-restaurant"
            value={values.restaurantId ?? ''}
            onChange={(e) =>
              set('restaurantId', e.target.value === '' ? null : e.target.value)
            }
            className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <option value="">— kein Restaurant zugeordnet —</option>
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {r.ort ? ` — ${r.ort}` : ''}
              </option>
            ))}
          </select>
          <a
            href="/admin/restaurants/neu"
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-4 font-sans text-xs uppercase tracking-[0.15em] text-bordeaux-light transition-colors hover:bg-gold/10"
          >
            + Neues Restaurant
          </a>
        </div>
      </FormField>

      <div className="grid gap-6 sm:grid-cols-3">
        <FormField
          label="Datum"
          htmlFor="e-datum"
          required
          error={errors.datum}
        >
          <Input
            id="e-datum"
            type="date"
            value={values.datum}
            onChange={(e) => set('datum', e.target.value)}
            required
            error={!!errors.datum}
          />
        </FormField>
        <FormField label="Uhrzeit" htmlFor="e-uhrzeit">
          <Input
            id="e-uhrzeit"
            type="time"
            value={values.uhrzeit}
            onChange={(e) => set('uhrzeit', e.target.value)}
          />
        </FormField>
        <FormField label="Einlass" htmlFor="e-einlass">
          <Input
            id="e-einlass"
            type="time"
            value={values.einlass}
            onChange={(e) => set('einlass', e.target.value)}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <FormField
          label="Preis pro Person (CHF)"
          htmlFor="e-preis"
          error={errors.preisProPerson}
        >
          <Input
            id="e-preis"
            type="number"
            min={0}
            step={1}
            value={values.preisProPerson}
            onChange={(e) =>
              set('preisProPerson', Number(e.target.value) || 0)
            }
            error={!!errors.preisProPerson}
          />
        </FormField>
        <FormField
          label="Kontingent gesamt"
          htmlFor="e-kont-ges"
          error={errors.kontingentGesamt}
        >
          <Input
            id="e-kont-ges"
            type="number"
            min={0}
            value={values.kontingentGesamt}
            onChange={(e) => {
              const n = Number(e.target.value) || 0
              set('kontingentGesamt', n)
              if (mode === 'create') set('kontingentVerfuegbar', n)
            }}
            error={!!errors.kontingentGesamt}
          />
        </FormField>
        <FormField
          label="Kontingent verfügbar"
          htmlFor="e-kont-frei"
          error={errors.kontingentVerfuegbar}
          hint={
            mode === 'create'
              ? 'Wird automatisch mit Gesamt-Kontingent befüllt.'
              : 'Achtung: Nur anpassen wenn Airtable-Bereinigung nötig ist.'
          }
        >
          <Input
            id="e-kont-frei"
            type="number"
            min={0}
            value={values.kontingentVerfuegbar}
            onChange={(e) =>
              set('kontingentVerfuegbar', Number(e.target.value) || 0)
            }
            error={!!errors.kontingentVerfuegbar}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          label="Mindestbelegung"
          htmlFor="e-mindest"
          error={errors.mindestBelegung}
          hint="Minimum verkaufter Tickets, damit der Event stattfindet. Wird der Wert nicht erreicht, schlägt das System ab der Warnschwelle Alarm."
        >
          <Input
            id="e-mindest"
            type="number"
            min={0}
            value={values.mindestBelegung}
            onChange={(e) =>
              set('mindestBelegung', Number(e.target.value) || 0)
            }
            error={!!errors.mindestBelegung}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Status" htmlFor="e-status">
          <select
            id="e-status"
            value={values.status}
            onChange={(e) =>
              set('status', e.target.value as EventFormValues['status'])
            }
            className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="Stornofrist (Stunden)"
          htmlFor="e-storno"
          hint="Leer lassen für den Standard-Wert aus den Einstellungen."
        >
          <Input
            id="e-storno"
            type="number"
            min={0}
            value={values.stornofristStunden ?? ''}
            onChange={(e) =>
              set(
                'stornofristStunden',
                e.target.value === '' ? null : Number(e.target.value) || 0,
              )
            }
          />
        </FormField>
      </div>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={values.schiffEvent}
          onChange={(e) => set('schiffEvent', e.target.checked)}
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Schiff-Event — wird im Ticket-UI mit einem Schiff-Badge markiert.
        </span>
      </label>

      <FormField
        label="Interne Notizen"
        htmlFor="e-notizen"
        hint="Nicht öffentlich sichtbar."
      >
        <textarea
          id="e-notizen"
          value={values.notizen}
          onChange={(e) => set('notizen', e.target.value)}
          rows={4}
          maxLength={1000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button type="submit" disabled={pending} size="lg">
          {pending
            ? 'Wird gespeichert …'
            : mode === 'create'
              ? 'Event anlegen'
              : 'Änderungen speichern'}
        </Button>
        {mode === 'edit' ? (
          <button
            type="button"
            onClick={handleArchive}
            disabled={archiving || pending}
            className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/10 disabled:opacity-50"
          >
            {archiving ? 'Archiviere …' : 'Archivieren'}
          </button>
        ) : null}
      </div>
    </form>
  )
}
