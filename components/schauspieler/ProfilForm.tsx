'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type Initial = {
  vorname: string
  nachname: string
  profilbildUrl: string | null
  bio: string | null
  rollenBeschreibung: string | null
  telefon: string | null
}

export function ProfilForm({ initial }: { initial: Initial }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [profilbildUrl, setProfilbildUrl] = useState(initial.profilbildUrl ?? '')
  const [bio, setBio] = useState(initial.bio ?? '')
  const [rollenBeschreibung, setRollenBeschreibung] = useState(
    initial.rollenBeschreibung ?? '',
  )
  const [telefon, setTelefon] = useState(initial.telefon ?? '')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setFieldErrors({})
    startTransition(async () => {
      try {
        const res = await fetch('/api/schauspieler/profil', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profilbildUrl: profilbildUrl.trim() || null,
            bio: bio.trim() || null,
            rollenBeschreibung: rollenBeschreibung.trim() || null,
            telefon: telefon.trim() || null,
          }),
        })
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
          fields?: Record<string, string>
        }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          setFieldErrors(data.fields ?? {})
          return
        }
        setSuccess('Profil aktualisiert.')
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-2xl flex-col gap-5 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5"
    >
      <ReadOnlyRow label="Vorname" value={initial.vorname} />
      <ReadOnlyRow label="Nachname" value={initial.nachname} />

      <Field
        id="profilbildUrl"
        label="Profilbild-URL"
        hint="Öffentliche URL (z.B. Cloudinary). Beginnt mit https://"
        error={fieldErrors.profilbildUrl}
      >
        <input
          id="profilbildUrl"
          type="url"
          value={profilbildUrl}
          onChange={(e) => setProfilbildUrl(e.target.value)}
          placeholder="https://..."
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        />
      </Field>

      <Field
        id="rollenBeschreibung"
        label="Typische Rollen"
        hint={'Kurzer Text, z.B. „Detektiv, schräge Nebenrollen, Bösewicht".'}
        error={fieldErrors.rollenBeschreibung}
      >
        <input
          id="rollenBeschreibung"
          type="text"
          value={rollenBeschreibung}
          onChange={(e) => setRollenBeschreibung(e.target.value)}
          maxLength={200}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        />
      </Field>

      <Field
        id="bio"
        label="Bio"
        hint="Ausführlicher Text für die öffentliche Team-Seite."
        error={fieldErrors.bio}
      >
        <textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={6}
          maxLength={2000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        />
      </Field>

      <Field
        id="telefon"
        label="Telefon (intern)"
        hint="Nur fürs Ensemble sichtbar — nie auf der öffentlichen Seite."
        error={fieldErrors.telefon}
      >
        <input
          id="telefon"
          type="tel"
          value={telefon}
          onChange={(e) => setTelefon(e.target.value)}
          maxLength={40}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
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
      {success ? (
        <div className="rounded-sm border border-green-600/40 bg-green-900/20 p-3 font-sans text-sm text-green-300">
          {success}
        </div>
      ) : null}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-sm border border-bordeaux-light/50 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20 disabled:opacity-50"
        >
          {pending ? 'Speichert …' : 'Speichern'}
        </button>
      </div>
    </form>
  )
}

function ReadOnlyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-sans text-xs uppercase tracking-wider text-foreground/50">
        {label}
      </span>
      <span className="font-sans text-sm text-foreground/70">
        {value || '—'}
      </span>
    </div>
  )
}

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
