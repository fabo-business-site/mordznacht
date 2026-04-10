'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

export type SchauspielerFormValues = {
  vorname: string
  nachname: string
  profilbildUrl: string
  bio: string
  rollenBeschreibung: string
  telefon: string
  notizen: string
  aktiv: boolean
}

const DEFAULTS: SchauspielerFormValues = {
  vorname: '',
  nachname: '',
  profilbildUrl: '',
  bio: '',
  rollenBeschreibung: '',
  telefon: '',
  notizen: '',
  aktiv: true,
}

export function SchauspielerForm({
  mode,
  schauspielerId,
  initial,
}: {
  mode: 'create' | 'edit'
  schauspielerId?: string
  initial?: Partial<SchauspielerFormValues>
}) {
  const router = useRouter()
  const [values, setValues] = useState<SchauspielerFormValues>({
    ...DEFAULTS,
    ...initial,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [deactivating, setDeactivating] = useState(false)

  function set<K extends keyof SchauspielerFormValues>(
    key: K,
    v: SchauspielerFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: v }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (values.vorname.trim().length < 2)
      local.vorname = 'Vorname angeben.'
    if (values.nachname.trim().length < 2)
      local.nachname = 'Nachname angeben.'
    if (
      values.profilbildUrl &&
      !/^https?:\/\//.test(values.profilbildUrl)
    )
      local.profilbildUrl = 'Muss mit http(s):// beginnen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    const body = {
      vorname: values.vorname.trim(),
      nachname: values.nachname.trim(),
      profilbildUrl: values.profilbildUrl || null,
      bio: values.bio || null,
      rollenBeschreibung: values.rollenBeschreibung || null,
      telefon: values.telefon || null,
      notizen: values.notizen || null,
      aktiv: values.aktiv,
    }

    startTransition(async () => {
      try {
        const url =
          mode === 'create'
            ? '/api/admin/schauspieler'
            : `/api/admin/schauspieler/${schauspielerId}`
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
        router.push('/admin/schauspieler/ensemble')
        router.refresh()
      } catch {
        setGlobalError('Netzwerkfehler.')
      }
    })
  }

  async function handleDeactivate() {
    if (!schauspielerId) return
    if (
      !window.confirm(
        'Diese Person wirklich deaktivieren? Bestehende Besetzungen bleiben erhalten.',
      )
    )
      return
    setDeactivating(true)
    setGlobalError(null)
    try {
      const res = await fetch(
        `/api/admin/schauspieler/${schauspielerId}`,
        {
          method: 'DELETE',
        },
      )
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
        }
        setGlobalError(data.error ?? 'Deaktivieren fehlgeschlagen.')
        return
      }
      router.push('/admin/schauspieler/ensemble')
      router.refresh()
    } catch {
      setGlobalError('Netzwerkfehler.')
    } finally {
      setDeactivating(false)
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

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          label="Vorname"
          htmlFor="s-vor"
          required
          error={errors.vorname}
        >
          <Input
            id="s-vor"
            value={values.vorname}
            onChange={(e) => set('vorname', e.target.value)}
            required
            error={!!errors.vorname}
          />
        </FormField>
        <FormField
          label="Nachname"
          htmlFor="s-nach"
          required
          error={errors.nachname}
        >
          <Input
            id="s-nach"
            value={values.nachname}
            onChange={(e) => set('nachname', e.target.value)}
            required
            error={!!errors.nachname}
          />
        </FormField>
      </div>

      <FormField
        label="Profilbild-URL"
        htmlFor="s-bild"
        error={errors.profilbildUrl}
        hint="Externe URL (z.B. Cloudinary). Optional."
      >
        <Input
          id="s-bild"
          type="url"
          value={values.profilbildUrl}
          onChange={(e) => set('profilbildUrl', e.target.value)}
          placeholder="https://res.cloudinary.com/…"
          error={!!errors.profilbildUrl}
        />
      </FormField>

      <FormField label="Telefon" htmlFor="s-tel">
        <Input
          id="s-tel"
          type="tel"
          value={values.telefon}
          onChange={(e) => set('telefon', e.target.value)}
          placeholder="+41 …"
        />
      </FormField>

      <FormField
        label="Bio"
        htmlFor="s-bio"
        hint="Öffentlich sichtbar auf /team wenn Aktiv=true."
      >
        <textarea
          id="s-bio"
          value={values.bio}
          onChange={(e) => set('bio', e.target.value)}
          rows={5}
          maxLength={2000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <FormField
        label="Rollen-Beschreibung"
        htmlFor="s-rollen"
        hint="Welche Rollen spielt diese Person typischerweise?"
      >
        <textarea
          id="s-rollen"
          value={values.rollenBeschreibung}
          onChange={(e) => set('rollenBeschreibung', e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <FormField
        label="Interne Notizen"
        htmlFor="s-notizen"
        hint="Nur intern sichtbar."
      >
        <textarea
          id="s-notizen"
          value={values.notizen}
          onChange={(e) => set('notizen', e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={values.aktiv}
          onChange={(e) => set('aktiv', e.target.checked)}
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Aktiv im Ensemble — wird auf der öffentlichen Team-Seite angezeigt
          und kann für Besetzungen ausgewählt werden.
        </span>
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button type="submit" disabled={pending} size="lg">
          {pending
            ? 'Wird gespeichert …'
            : mode === 'create'
              ? 'Anlegen'
              : 'Speichern'}
        </Button>
        {mode === 'edit' && values.aktiv ? (
          <button
            type="button"
            onClick={handleDeactivate}
            disabled={deactivating || pending}
            className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-bordeaux/10 disabled:opacity-50"
          >
            {deactivating ? 'Deaktiviere …' : 'Deaktivieren'}
          </button>
        ) : null}
      </div>
    </form>
  )
}
