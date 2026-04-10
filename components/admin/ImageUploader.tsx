'use client'

import { useRef, useState } from 'react'

/**
 * Wiederverwendbarer Bild-Uploader für den Admin-Bereich.
 *
 * Modi:
 *  - single: Ein einzelnes Bild (Logo, Titelbild). value = string|null.
 *  - multiple: Mehrere Bilder (Galerie). value = string[].
 *
 * Der Upload geht an /api/admin/upload (Cloudinary-Backend) und liefert
 * eine URL zurück, die als Form-State gespeichert wird. Das Speichern in
 * Airtable passiert im umgebenden Formular.
 */

type Props =
  | {
      mode: 'single'
      label: string
      folder: string
      value: string | null
      onChange: (url: string | null) => void
      disabled?: boolean
    }
  | {
      mode: 'multiple'
      label: string
      folder: string
      value: string[]
      onChange: (urls: string[]) => void
      max?: number
      disabled?: boolean
    }

export function ImageUploader(props: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function uploadFile(file: File): Promise<string | null> {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('folder', props.folder)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      setError(data.error ?? 'Upload fehlgeschlagen.')
      return null
    }
    const data = (await res.json()) as { url?: string }
    return data.url ?? null
  }

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setError(null)
    setUploading(true)
    try {
      if (props.mode === 'single') {
        const url = await uploadFile(files[0])
        if (url) props.onChange(url)
      } else {
        const uploaded: string[] = []
        for (const file of files) {
          const url = await uploadFile(file)
          if (url) uploaded.push(url)
        }
        const next = [...props.value, ...uploaded]
        const max = props.max ?? 20
        props.onChange(next.slice(0, max))
      }
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function removeSingle() {
    if (props.mode === 'single') props.onChange(null)
  }

  function removeAt(idx: number) {
    if (props.mode === 'multiple') {
      props.onChange(props.value.filter((_, i) => i !== idx))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          {props.label}
        </span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || props.disabled}
          className="inline-flex min-h-[36px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-4 font-sans text-xs uppercase tracking-[0.15em] text-bordeaux-light transition-colors hover:bg-gold/10 disabled:opacity-50"
        >
          {uploading ? 'Lädt…' : 'Bild hochladen'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={props.mode === 'multiple'}
          onChange={handleChange}
          className="hidden"
        />
      </div>

      {error ? (
        <p className="font-sans text-xs text-bordeaux-light">{error}</p>
      ) : null}

      {props.mode === 'single' ? (
        props.value ? (
          <div className="relative inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={props.value}
              alt="Vorschau"
              className="h-32 w-auto rounded-sm border border-bordeaux-light/20 bg-black object-contain"
            />
            <button
              type="button"
              onClick={removeSingle}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-bordeaux-light/60 bg-black font-sans text-xs text-bordeaux-light hover:bg-bordeaux/30"
              aria-label="Bild entfernen"
            >
              ×
            </button>
          </div>
        ) : (
          <p className="font-sans text-xs text-foreground/50">
            Noch kein Bild hochgeladen.
          </p>
        )
      ) : props.value.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {props.value.map((url, idx) => (
            <li
              key={`${url}-${idx}`}
              className="relative overflow-hidden rounded-sm border border-bordeaux-light/20 bg-black"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Foto ${idx + 1}`}
                className="h-28 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full border border-bordeaux-light/60 bg-black/80 font-sans text-xs text-bordeaux-light hover:bg-bordeaux/40"
                aria-label={`Foto ${idx + 1} entfernen`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-sans text-xs text-foreground/50">
          Noch keine Fotos hochgeladen.
        </p>
      )}
    </div>
  )
}
