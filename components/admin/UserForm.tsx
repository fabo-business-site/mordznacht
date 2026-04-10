'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ROLES, type Role } from '@/lib/auth/roles'

type EnsembleOption = {
  id: string
  name: string
  aktiv: boolean
  hasOtherUser: boolean
}

type Initial = {
  email: string
  name: string
  rollen: Role[]
  aktiv: boolean
  linkedSchauspielerId: string | null
}

type Props = {
  userId: string
  initial: Initial
  ensemble: EnsembleOption[]
}

const ROLE_OPTIONS: { value: Role; label: string; hint?: string }[] = [
  { value: ROLES.SUPER_ADMIN, label: 'Super-Admin', hint: 'Alle Rechte' },
  { value: ROLES.ADMIN_EVENT, label: 'Admin Event' },
  { value: ROLES.ADMIN_FINANZEN, label: 'Admin Finanzen' },
  { value: ROLES.ADMIN_SCHAUSPIELER, label: 'Admin Schauspieler' },
  {
    value: ROLES.SCHAUSPIELER,
    label: 'Schauspieler',
    hint: 'Zugriff auf /schauspieler-Bereich',
  },
  { value: ROLES.KUNDE, label: 'Kunde' },
]

export function UserForm({ userId, initial, ensemble }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [rollen, setRollen] = useState<Role[]>(initial.rollen)
  const [aktiv, setAktiv] = useState<boolean>(initial.aktiv)
  const [linkedId, setLinkedId] = useState<string>(
    initial.linkedSchauspielerId ?? '',
  )
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  // Password reset
  const [newPassword, setNewPassword] = useState<string>('')
  const [pwStatus, setPwStatus] = useState<string | null>(null)

  function toggleRole(role: Role) {
    setRollen((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    )
  }

  function handleSave() {
    setError(null)
    setSuccess(null)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rollen,
            aktiv,
            linkedSchauspielerId: linkedId || null,
          }),
        })
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
        }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          return
        }
        setSuccess('User aktualisiert.')
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  function handlePasswordReset() {
    if (newPassword.length < 8) {
      setPwStatus('Passwort muss mindestens 8 Zeichen lang sein.')
      return
    }
    setPwStatus(null)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/users/${userId}/password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: newPassword }),
        })
        const data = (await res.json().catch(() => ({}))) as {
          error?: string
        }
        if (!res.ok) {
          setPwStatus(data.error ?? 'Passwort-Reset fehlgeschlagen.')
          return
        }
        setPwStatus('Neues Passwort gesetzt.')
        setNewPassword('')
      } catch {
        setPwStatus('Netzwerkfehler.')
      }
    })
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <section className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
        <h2 className="mb-4 font-display text-xl text-foreground">Stammdaten</h2>
        <ReadOnlyRow label="Email" value={initial.email} mono />
        <ReadOnlyRow label="Name" value={initial.name || '—'} />
      </section>

      <section className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
        <h2 className="mb-4 font-display text-xl text-foreground">Rollen</h2>
        <div className="flex flex-col gap-2">
          {ROLE_OPTIONS.map((r) => (
            <label
              key={r.value}
              className="flex items-start gap-3 rounded-sm border border-bordeaux-light/10 bg-[#141414] px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                checked={rollen.includes(r.value)}
                onChange={() => toggleRole(r.value)}
                className="mt-0.5 h-4 w-4 accent-gold"
              />
              <div>
                <div className="font-sans text-foreground">{r.label}</div>
                {r.hint ? (
                  <div className="font-sans text-xs text-foreground/50">
                    {r.hint}
                  </div>
                ) : null}
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
        <h2 className="mb-4 font-display text-xl text-foreground">
          Schauspieler-Verlinkung
        </h2>
        <p className="mb-3 font-sans text-xs text-foreground/60">
          Verknüpft diesen User mit einem Ensemble-Eintrag. Der Schauspieler
          sieht danach in <code>/schauspieler</code> seine eigenen Proben,
          Events und Umfragen.
        </p>
        <select
          value={linkedId}
          onChange={(e) => setLinkedId(e.target.value)}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        >
          <option value="">— Keine Verknüpfung —</option>
          {ensemble.map((s) => (
            <option key={s.id} value={s.id} disabled={s.hasOtherUser}>
              {s.name}
              {!s.aktiv ? ' (inaktiv)' : ''}
              {s.hasOtherUser ? ' — schon verknüpft' : ''}
            </option>
          ))}
        </select>
      </section>

      <section className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5">
        <h2 className="mb-4 font-display text-xl text-foreground">Status</h2>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={aktiv}
            onChange={(e) => setAktiv(e.target.checked)}
            className="h-4 w-4 accent-gold"
          />
          <span className="text-foreground">User ist aktiv</span>
        </label>
        <p className="mt-2 font-sans text-xs text-foreground/50">
          Inaktive User können sich nicht einloggen.
        </p>
      </section>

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

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={pending}
          className="rounded-sm border border-bordeaux-light/50 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20 disabled:opacity-50"
        >
          {pending ? 'Speichert …' : 'Speichern'}
        </button>
      </div>

      <section className="rounded-2xl border border-bordeaux-light/30 bg-[#0c0c0c] p-5">
        <h2 className="mb-2 font-display text-xl text-bordeaux-light">
          Passwort zurücksetzen
        </h2>
        <p className="mb-3 font-sans text-xs text-foreground/60">
          Setzt ein neues Passwort für diesen User. Teile es sicher mit —
          der User sollte es nach dem ersten Login ändern.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Neues Passwort (min. 8 Zeichen)"
            className="flex-1 rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-mono text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={handlePasswordReset}
            disabled={pending}
            className="rounded-sm border border-bordeaux-light/60 bg-bordeaux/20 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-bordeaux/30 disabled:opacity-50"
          >
            Zurücksetzen
          </button>
        </div>
        {pwStatus ? (
          <div className="mt-2 font-sans text-xs text-foreground/70">
            {pwStatus}
          </div>
        ) : null}
      </section>
    </div>
  )
}

function ReadOnlyRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="mb-2 flex flex-col gap-0.5">
      <span className="font-sans text-xs uppercase tracking-wider text-foreground/50">
        {label}
      </span>
      <span
        className={`text-sm text-foreground/90 ${
          mono ? 'font-mono' : 'font-sans'
        }`}
      >
        {value}
      </span>
    </div>
  )
}
