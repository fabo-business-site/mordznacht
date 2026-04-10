'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { ImageUploader } from '@/components/admin/ImageUploader'

type FieldErrors = Record<string, string | undefined>

export type RestaurantFormValues = {
  name: string
  logoUrl: string | null
  adresse: string
  plz: string
  ort: string
  website: string
  telefon: string
  beschreibung: string
  fotos: string[]
  aktiv: boolean
}

export type RestaurantFormProps = {
  mode: 'create' | 'edit'
  restaurantId?: string
  initial?: Partial<RestaurantFormValues>
  /** Wird nach erfolgreichem Speichern mit dem Restaurant-Payload aufgerufen.
   *  Default: Zurück zu /admin/restaurants. */
  onSaved?: (restaurant: { id: string; name: string }) => void
  /** Wenn true: kompakte Variante ohne äusseren Rand (Modal). */
  compact?: boolean
}

const DEFAULTS: RestaurantFormValues = {
  name: '',
  logoUrl: null,
  adresse: '',
  plz: '',
  ort: '',
  website: '',
  telefon: '',
  beschreibung: '',
  fotos: [],
  aktiv: true,
}

export function RestaurantForm({
  mode,
  restaurantId,
  initial,
  onSaved,
  compact = false,
}: RestaurantFormProps) {
  const router = useRouter()
  const [values, setValues] = useState<RestaurantFormValues>({
    ...DEFAULTS,
    ...initial,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [deleting, setDeleting] = useState(false)

  function set<K extends keyof RestaurantFormValues>(
    key: K,
    v: RestaurantFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: v }))
  }

  function buildBody() {
    return {
      name: values.name.trim(),
      logoUrl: values.logoUrl,
      adresse: values.adresse.trim() || null,
      plz: values.plz.trim() || null,
      ort: values.ort.trim() || null,
      website: values.website.trim() || null,
      telefon: values.telefon.trim() || null,
      beschreibung: values.beschreibung.trim() || null,
      fotos: values.fotos,
      aktiv: values.aktiv,
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (values.name.trim().length < 2) local.name = 'Name angeben.'
    if (values.website && !/^https?:\/\//.test(values.website)) {
      local.website = 'Muss mit http:// oder https:// beginnen.'
    }
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const url =
          mode === 'create'
            ? '/api/admin/restaurants'
            : `/api/admin/restaurants/${restaurantId}`
        const method = mode === 'create' ? 'POST' : 'PATCH'
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildBody()),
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
        const data = (await res.json()) as {
          restaurant: { id: string; name: string }
        }
        if (onSaved) {
          onSaved(data.restaurant)
        } else {
          router.push('/admin/restaurants')
          router.refresh()
        }
      } catch {
        setGlobalError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
  }

  async function handleDelete() {
    if (!restaurantId) return
    if (
      !window.confirm(
        'Restaurant endgültig löschen? Funktioniert nur wenn keine Events verknüpft sind.',
      )
    )
      return
    setDeleting(true)
    setGlobalError(null)
    try {
      const res = await fetch(`/api/admin/restaurants/${restaurantId}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        setGlobalError(data.error ?? 'Löschen fehlgeschlagen.')
        return
      }
      router.push('/admin/restaurants')
      router.refresh()
    } catch {
      setGlobalError('Netzwerkfehler beim Löschen.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={
        compact
          ? 'flex flex-col gap-6'
          : 'flex flex-col gap-6 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 sm:p-8'
      }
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
        label="Name"
        htmlFor="r-name"
        required
        error={errors.name}
        hint="Wird auf der Homepage und in Event-Listen angezeigt."
      >
        <Input
          id="r-name"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          required
          error={!!errors.name}
        />
      </FormField>

      <ImageUploader
        mode="single"
        label="Logo"
        folder="restaurants/logos"
        value={values.logoUrl}
        onChange={(url) => set('logoUrl', url)}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Adresse" htmlFor="r-adresse" error={errors.adresse}>
          <Input
            id="r-adresse"
            value={values.adresse}
            onChange={(e) => set('adresse', e.target.value)}
            placeholder="Musterstrasse 12"
          />
        </FormField>
        <FormField label="Telefon" htmlFor="r-telefon" error={errors.telefon}>
          <Input
            id="r-telefon"
            value={values.telefon}
            onChange={(e) => set('telefon', e.target.value)}
            placeholder="+41 71 123 45 67"
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-[160px_1fr]">
        <FormField label="PLZ" htmlFor="r-plz" error={errors.plz}>
          <Input
            id="r-plz"
            value={values.plz}
            onChange={(e) => set('plz', e.target.value)}
          />
        </FormField>
        <FormField label="Ort" htmlFor="r-ort" error={errors.ort}>
          <Input
            id="r-ort"
            value={values.ort}
            onChange={(e) => set('ort', e.target.value)}
          />
        </FormField>
      </div>

      <FormField
        label="Website"
        htmlFor="r-website"
        error={errors.website}
        hint="Vollständige URL inkl. https://"
      >
        <Input
          id="r-website"
          type="url"
          value={values.website}
          onChange={(e) => set('website', e.target.value)}
          placeholder="https://restaurant-xy.ch"
          error={!!errors.website}
        />
      </FormField>

      <FormField
        label="Beschreibung"
        htmlFor="r-beschreibung"
        error={errors.beschreibung}
        hint="Max. 4000 Zeichen. Wird auf der Restaurant-Detail-Seite angezeigt."
      >
        <textarea
          id="r-beschreibung"
          value={values.beschreibung}
          onChange={(e) => set('beschreibung', e.target.value)}
          rows={5}
          maxLength={4000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <ImageUploader
        mode="multiple"
        label="Fotos (Galerie)"
        folder="restaurants/fotos"
        value={values.fotos}
        onChange={(urls) => set('fotos', urls)}
        max={20}
      />

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={values.aktiv}
          onChange={(e) => set('aktiv', e.target.checked)}
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Aktiv — wenn deaktiviert, erscheint das Restaurant weder auf der
          Homepage noch in den Event-Listen.
        </span>
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Button type="submit" disabled={pending} size="lg">
          {pending
            ? 'Wird gespeichert …'
            : mode === 'create'
              ? 'Restaurant anlegen'
              : 'Änderungen speichern'}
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
