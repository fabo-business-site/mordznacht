'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { CmsNews, NewsKategorie, NewsStatus } from '@/lib/airtable/cms'

type Props = {
  mode: 'create' | 'edit'
  initial: Partial<CmsNews>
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

function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

export function NewsForm({ mode, initial }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [titel, setTitel] = useState(initial.titel ?? '')
  const [slug, setSlug] = useState(initial.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug))
  const [kurzbeschreibung, setKurzbeschreibung] = useState(
    initial.kurzbeschreibung ?? '',
  )
  const [inhalt, setInhalt] = useState(initial.inhalt ?? '')
  const [titelbildUrl, setTitelbildUrl] = useState(initial.titelbildUrl ?? '')
  const [kategorie, setKategorie] = useState<NewsKategorie>(
    initial.kategorie ?? 'news',
  )
  const [status, setStatus] = useState<NewsStatus>(initial.status ?? 'entwurf')
  const [publiziertAm, setPubliziertAm] = useState<string>(
    isoToDateInput(initial.publiziertAm) ||
      new Date().toISOString().slice(0, 10),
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
      inhalt: inhalt.trim(),
      titelbildUrl: titelbildUrl.trim() || null,
      kategorie,
      status,
      publiziertAm: publiziertAm || null,
    }
    const url =
      mode === 'create'
        ? '/api/admin/cms/news'
        : `/api/admin/cms/news/${initial.id}`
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
          news?: CmsNews
        }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          setFieldErrors(data.fields ?? {})
          return
        }
        if (mode === 'create' && data.news) {
          router.push(`/admin/cms/news/${data.news.id}`)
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

      <Field id="slug" label="Slug" error={fieldErrors.slug}>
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="kategorie" label="Kategorie">
          <select
            id="kategorie"
            value={kategorie}
            onChange={(e) => setKategorie(e.target.value as NewsKategorie)}
            className={inputClass}
          >
            <option value="news">News</option>
            <option value="zeitungsartikel">Zeitungsartikel</option>
            <option value="pressemitteilung">Pressemitteilung</option>
          </select>
        </Field>

        <Field id="status" label="Status">
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as NewsStatus)}
            className={inputClass}
          >
            <option value="entwurf">Entwurf</option>
            <option value="publiziert">Publiziert</option>
          </select>
        </Field>
      </div>

      <Field
        id="publiziertAm"
        label="Publiziert am"
        error={fieldErrors.publiziertAm}
        hint="Bei Entwürfen wird dieses Datum noch nicht auf der Website angezeigt."
      >
        <input
          id="publiziertAm"
          type="date"
          value={publiziertAm}
          onChange={(e) => setPubliziertAm(e.target.value)}
          className={`${inputClass} font-mono`}
        />
      </Field>

      <Field
        id="kurzbeschreibung"
        label="Kurzbeschreibung"
        error={fieldErrors.kurzbeschreibung}
        hint="Teaser für die Übersichtsseite."
      >
        <textarea
          id="kurzbeschreibung"
          rows={2}
          value={kurzbeschreibung}
          onChange={(e) => setKurzbeschreibung(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field id="inhalt" label="Inhalt" error={fieldErrors.inhalt}>
        <textarea
          id="inhalt"
          rows={14}
          required
          value={inhalt}
          onChange={(e) => setInhalt(e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field
        id="titelbildUrl"
        label="Titelbild-URL"
        error={fieldErrors.titelbildUrl}
      >
        <input
          id="titelbildUrl"
          type="url"
          value={titelbildUrl}
          onChange={(e) => setTitelbildUrl(e.target.value)}
          placeholder="https://…"
          className={`${inputClass} font-mono`}
        />
      </Field>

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
              ? 'Artikel anlegen'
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
