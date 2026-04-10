'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { CmsStueck } from '@/lib/airtable/cms'

type Props = {
  mode: 'create' | 'edit'
  initial: Partial<CmsStueck>
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function StueckForm({ mode, initial }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [titel, setTitel] = useState(initial.titel ?? '')
  const [slug, setSlug] = useState(initial.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug))
  const [kurzbeschreibung, setKurzbeschreibung] = useState(
    initial.kurzbeschreibung ?? '',
  )
  const [beschreibung, setBeschreibung] = useState(initial.beschreibung ?? '')
  const [bildUrl, setBildUrl] = useState(initial.bildUrl ?? '')
  const [status, setStatus] = useState<'Aktiv' | 'Archiv'>(
    initial.status ?? 'Aktiv',
  )
  const [seoTitel, setSeoTitel] = useState(initial.seoTitel ?? '')
  const [seoBeschreibung, setSeoBeschreibung] = useState(
    initial.seoBeschreibung ?? '',
  )
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function handleTitelChange(value: string) {
    setTitel(value)
    if (!slugTouched) setSlug(slugify(value))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    const body = {
      titel: titel.trim(),
      slug: slug.trim(),
      kurzbeschreibung: kurzbeschreibung.trim() || null,
      beschreibung: beschreibung.trim() || null,
      bildUrl: bildUrl.trim() || null,
      status,
      seoTitel: seoTitel.trim() || null,
      seoBeschreibung: seoBeschreibung.trim() || null,
    }
    const url =
      mode === 'create'
        ? '/api/admin/cms/stuecke'
        : `/api/admin/cms/stuecke/${initial.id}`
    const method = mode === 'create' ? 'POST' : 'PATCH'
    startTransition(async () => {
      try {
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
          fields?: Record<string, string>
          stueck?: CmsStueck
        }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          setFieldErrors(data.fields ?? {})
          return
        }
        if (mode === 'create' && data.stueck) {
          router.push(`/admin/cms/stuecke/${data.stueck.id}`)
        } else {
          router.refresh()
        }
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-3xl flex-col gap-5 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5"
    >
      <Field id="titel" label="Titel" error={fieldErrors.titel}>
        <input
          id="titel"
          type="text"
          required
          value={titel}
          onChange={(e) => handleTitelChange(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        id="slug"
        label="Slug"
        error={fieldErrors.slug}
        hint={'URL-Fragment, z.B. „alphuette-des-wahnsinns".'}
      >
        <input
          id="slug"
          type="text"
          required
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value)
            setSlugTouched(true)
          }}
          className={`${inputClass} font-mono`}
        />
      </Field>

      <Field
        id="kurzbeschreibung"
        label="Kurzbeschreibung"
        error={fieldErrors.kurzbeschreibung}
      >
        <textarea
          id="kurzbeschreibung"
          rows={2}
          value={kurzbeschreibung}
          onChange={(e) => setKurzbeschreibung(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        id="beschreibung"
        label="Beschreibung"
        error={fieldErrors.beschreibung}
        hint="Langer Text. Markdown ist möglich, wird auf der Seite gerendert."
      >
        <textarea
          id="beschreibung"
          rows={10}
          value={beschreibung}
          onChange={(e) => setBeschreibung(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field id="bildUrl" label="Titelbild-URL" error={fieldErrors.bildUrl}>
        <input
          id="bildUrl"
          type="url"
          value={bildUrl}
          onChange={(e) => setBildUrl(e.target.value)}
          placeholder="https://…"
          className={`${inputClass} font-mono`}
        />
      </Field>

      <Field id="status" label="Status">
        <select
          id="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'Aktiv' | 'Archiv')}
          className={inputClass}
        >
          <option value="Aktiv">Aktiv (öffentlich sichtbar)</option>
          <option value="Archiv">Archiv (nicht mehr öffentlich)</option>
        </select>
      </Field>

      <div className="rounded-sm border border-bordeaux-light/10 bg-[#141414] p-4">
        <h3 className="mb-3 font-sans text-xs uppercase tracking-wider text-foreground/60">
          SEO
        </h3>
        <div className="flex flex-col gap-4">
          <Field
            id="seoTitel"
            label="SEO-Titel"
            error={fieldErrors.seoTitel}
            hint="Fällt auf den Titel zurück, wenn leer."
          >
            <input
              id="seoTitel"
              type="text"
              value={seoTitel}
              onChange={(e) => setSeoTitel(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            id="seoBeschreibung"
            label="SEO-Beschreibung"
            error={fieldErrors.seoBeschreibung}
          >
            <textarea
              id="seoBeschreibung"
              rows={2}
              value={seoBeschreibung}
              onChange={(e) => setSeoBeschreibung(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {error}
        </div>
      ) : null}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-sm border border-bordeaux-light/50 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20 disabled:opacity-50"
        >
          {pending
            ? 'Speichert …'
            : mode === 'create'
              ? 'Stück anlegen'
              : 'Änderungen speichern'}
        </button>
      </div>
    </form>
  )
}

const inputClass =
  'w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none'

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="font-sans text-xs uppercase tracking-wider text-foreground/60"
      >
        {label}
      </label>
      {children}
      {hint ? (
        <span className="font-sans text-xs text-foreground/40">{hint}</span>
      ) : null}
      {error ? (
        <span className="font-sans text-xs text-bordeaux-light">{error}</span>
      ) : null}
    </div>
  )
}
