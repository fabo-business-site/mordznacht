'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

/**
 * Registrierungs-Formular (kunde-Rolle, Double-Opt-In).
 *
 * Die eigentliche User-Anlage läuft über POST /api/auth/register und erzeugt
 * einen unbestätigten Kunden. Nach erfolgreicher Anlage wird auf eine
 * Bestätigungsseite geleitet.
 */
export function RegisterForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [pending, startTransition] = useTransition()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const localErrors: FieldErrors = {}
    if (name.trim().length < 2) localErrors.name = 'Bitte Namen angeben.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      localErrors.email = 'Ungültige E-Mail-Adresse.'
    if (password.length < 8)
      localErrors.password = 'Mindestens 8 Zeichen.'
    if (password !== passwordConfirm)
      localErrors.passwordConfirm = 'Passwörter stimmen nicht überein.'
    if (!acceptTerms)
      localErrors.acceptTerms = 'Bitte AGB und Datenschutz akzeptieren.'

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
            fields?: FieldErrors
          }
          if (data.fields) setErrors(data.fields)
          setGlobalError(data.error ?? 'Registrierung fehlgeschlagen.')
          return
        }
        setSubmitted(true)
      } catch {
        setGlobalError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-sm border border-bordeaux-light/40 bg-[#0c0c0c] px-6 py-8 text-center"
      >
        <p className="font-serif text-2xl text-bordeaux-light">Fast geschafft</p>
        <p className="mt-3 text-foreground/80">
          Wir haben dir eine Bestätigungs-Mail an <strong>{email}</strong>{' '}
          geschickt. Bitte klicke auf den Link darin, um dein Konto zu
          aktivieren.
        </p>
        <div className="mt-6">
          <Button href="/" variant="secondary">
            Zurück zur Startseite
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <FormField
        label="Name"
        htmlFor="register-name"
        required
        error={errors.name}
      >
        <Input
          id="register-name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={!!errors.name}
          required
        />
      </FormField>

      <FormField
        label="E-Mail"
        htmlFor="register-email"
        required
        error={errors.email}
      >
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={!!errors.email}
          required
        />
      </FormField>

      <FormField
        label="Passwort"
        htmlFor="register-password"
        hint="Mindestens 8 Zeichen."
        required
        error={errors.password}
      >
        <Input
          id="register-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={!!errors.password}
          required
          minLength={8}
        />
      </FormField>

      <FormField
        label="Passwort bestätigen"
        htmlFor="register-password-confirm"
        required
        error={errors.passwordConfirm}
      >
        <Input
          id="register-password-confirm"
          type="password"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          error={!!errors.passwordConfirm}
          required
        />
      </FormField>

      <label className="mt-2 flex items-start gap-3 text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-bordeaux"
        />
        <span>
          Ich akzeptiere die{' '}
          <Link href="/agb" className="text-bordeaux-light hover:underline">
            AGB
          </Link>{' '}
          und die{' '}
          <Link href="/datenschutz" className="text-bordeaux-light hover:underline">
            Datenschutzerklärung
          </Link>
          .
        </span>
      </label>
      {errors.acceptTerms ? (
        <p role="alert" className="text-xs text-bordeaux-light">
          {errors.acceptTerms}
        </p>
      ) : null}

      {globalError ? (
        <p role="alert" className="text-sm text-bordeaux-light">
          {globalError}
        </p>
      ) : null}

      <Button type="submit" variant="primary" fullWidth disabled={pending}>
        {pending ? 'Konto wird angelegt…' : 'Konto erstellen'}
      </Button>

      <p className="text-center text-sm text-foreground/60">
        Bereits registriert?{' '}
        <Link href="/login" className="text-bordeaux-light hover:underline">
          Anmelden
        </Link>
      </p>
    </form>
  )
}
