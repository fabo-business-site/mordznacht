'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ROLES, type Role } from '@/lib/auth/roles'

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: ROLES.SUPER_ADMIN, label: 'Super-Admin' },
  { value: ROLES.ADMIN_EVENT, label: 'Admin Event' },
  { value: ROLES.ADMIN_FINANZEN, label: 'Admin Finanzen' },
  { value: ROLES.ADMIN_SCHAUSPIELER, label: 'Admin Schauspieler' },
  { value: ROLES.SCHAUSPIELER, label: 'Schauspieler' },
  { value: ROLES.KUNDE, label: 'Kunde' },
]

export function NewUserForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [email, setEmail] = useState('')
  const [vorname, setVorname] = useState('')
  const [nachname, setNachname] = useState('')
  const [password, setPassword] = useState('')
  const [rollen, setRollen] = useState<Role[]>([ROLES.SCHAUSPIELER])
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function toggleRole(role: Role) {
    setRollen((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            vorname: vorname.trim(),
            nachname: nachname.trim(),
            password,
            rollen,
          }),
        })
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
          fields?: Record<string, string>
          user?: { id: string }
        }
        if (!res.ok || !data.user) {
          setError(data.error ?? 'User konnte nicht angelegt werden.')
          setFieldErrors(data.fields ?? {})
          return
        }
        router.push(`/admin/users/${data.user.id}`)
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
      <Field id="email" label="Email" error={fieldErrors.email}>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-mono text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="vorname" label="Vorname" error={fieldErrors.vorname}>
          <input
            id="vorname"
            type="text"
            value={vorname}
            onChange={(e) => setVorname(e.target.value)}
            className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
          />
        </Field>
        <Field id="nachname" label="Nachname" error={fieldErrors.nachname}>
          <input
            id="nachname"
            type="text"
            value={nachname}
            onChange={(e) => setNachname(e.target.value)}
            className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
          />
        </Field>
      </div>

      <Field
        id="password"
        label="Temp-Passwort"
        error={fieldErrors.password}
        hint="Mindestens 8 Zeichen. Der User sollte es nach dem ersten Login ändern."
      >
        <input
          id="password"
          type="text"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-mono text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        />
      </Field>

      <div>
        <span className="mb-2 block font-sans text-xs uppercase tracking-wider text-foreground/60">
          Rollen
        </span>
        <div className="flex flex-col gap-2">
          {ROLE_OPTIONS.map((r) => (
            <label
              key={r.value}
              className="flex items-center gap-3 rounded-sm border border-bordeaux-light/10 bg-[#141414] px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                checked={rollen.includes(r.value)}
                onChange={() => toggleRole(r.value)}
                className="h-4 w-4 accent-gold"
              />
              <span className="text-foreground">{r.label}</span>
            </label>
          ))}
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
          {pending ? 'Lege an …' : 'User anlegen'}
        </button>
      </div>
    </form>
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
