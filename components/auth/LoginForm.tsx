'use client'

import { useState, useTransition } from 'react'
import { signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { Divider } from '@/components/ui/Divider'

type ProviderFlags = {
  google: boolean
  facebook: boolean
  resend: boolean
}

/**
 * Login-Formular mit allen vier Methoden aus Brief Abschnitt 7:
 *   1. Email + Passwort (Credentials)
 *   2. Google OAuth
 *   3. Facebook OAuth
 *   4. Magic Link via Resend (Nodemailer-Ersatz)
 *
 * OAuth- und Magic-Link-Buttons werden nur gerendert wenn die jeweiligen
 * Env-Vars gesetzt sind — der Server reicht die Flags als Prop durch.
 */
export function LoginForm({ providers }: { providers: ProviderFlags }) {
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/'
  const urlError = searchParams.get('error')

  const [mode, setMode] = useState<'password' | 'magic-link'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()

  const urlErrorMessage = urlError ? mapAuthError(urlError) : null

  /**
   * Leitet Nutzer nach dem Login basierend auf ihrer höchsten Rolle weiter.
   * Wenn ein expliziter callbackUrl in der URL gesetzt ist, wird dieser
   * bevorzugt (z.B. wenn Middleware den User auf Login umgeleitet hat).
   */
  async function resolvePostLoginTarget(): Promise<string> {
    const explicit = searchParams.get('callbackUrl')
    if (explicit && explicit !== '/') return explicit
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' })
      if (!res.ok) return '/'
      const session = await res.json()
      const rollen: string[] = session?.user?.rollen ?? []
      if (
        rollen.includes('super_admin') ||
        rollen.includes('admin_event') ||
        rollen.includes('admin_finanzen') ||
        rollen.includes('admin_schauspieler')
      ) {
        return '/admin'
      }
      if (rollen.includes('schauspieler')) return '/schauspieler'
      if (rollen.includes('kunde')) return '/dashboard'
    } catch {
      // Fallback unten
    }
    return '/'
  }

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    startTransition(async () => {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl,
      })
      if (!result) {
        setFormError('Unerwarteter Fehler. Bitte erneut versuchen.')
        return
      }
      if (result.error) {
        setFormError('E-Mail oder Passwort ungültig.')
        return
      }
      const target = await resolvePostLoginTarget()
      window.location.href = target
    })
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    startTransition(async () => {
      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl,
      })
      if (result?.error) {
        setFormError('Magic Link konnte nicht versendet werden.')
        return
      }
      setSent(true)
    })
  }

  return (
    <div className="flex flex-col gap-8">
      {urlErrorMessage ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/60 bg-bordeaux/10 px-4 py-3 text-sm text-foreground/90"
        >
          {urlErrorMessage}
        </div>
      ) : null}

      {sent ? (
        <div
          role="status"
          className="rounded-sm border border-bordeaux-light/40 bg-[#0c0c0c] px-4 py-5 text-sm text-foreground/90"
        >
          <p className="font-serif text-lg text-bordeaux-light">E-Mail versendet</p>
          <p className="mt-1">
            Öffne dein Postfach unter <strong>{email}</strong> und klicke auf
            den Login-Link.
          </p>
        </div>
      ) : mode === 'password' ? (
        <form onSubmit={handleCredentials} className="flex flex-col gap-4" noValidate>
          <FormField label="E-Mail" htmlFor="login-email" required>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!formError}
            />
          </FormField>
          <FormField label="Passwort" htmlFor="login-password" required>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={!!formError}
            />
          </FormField>
          {formError ? (
            <p role="alert" className="text-sm text-bordeaux-light">
              {formError}
            </p>
          ) : null}
          <Button type="submit" variant="primary" fullWidth disabled={pending}>
            {pending ? 'Anmelden…' : 'Anmelden'}
          </Button>
          <div className="flex items-center justify-between text-sm">
            <Link href="/passwort-vergessen" className="text-bordeaux-light hover:underline">
              Passwort vergessen?
            </Link>
            {providers.resend ? (
              <button
                type="button"
                onClick={() => setMode('magic-link')}
                className="text-foreground/70 hover:text-bordeaux-light"
              >
                Magic-Link stattdessen
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        <form onSubmit={handleMagicLink} className="flex flex-col gap-4" noValidate>
          <p className="text-sm text-foreground/70">
            Wir senden Ihnen einen einmaligen Login-Link per E-Mail zu.
          </p>
          <FormField label="E-Mail" htmlFor="magic-email" required>
            <Input
              id="magic-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!formError}
            />
          </FormField>
          {formError ? (
            <p role="alert" className="text-sm text-bordeaux-light">
              {formError}
            </p>
          ) : null}
          <Button type="submit" variant="primary" fullWidth disabled={pending}>
            {pending ? 'Wird versendet…' : 'Magic-Link senden'}
          </Button>
          <button
            type="button"
            onClick={() => setMode('password')}
            className="text-center text-sm text-foreground/70 hover:text-bordeaux-light"
          >
            Mit Passwort anmelden
          </button>
        </form>
      )}

      {(providers.google || providers.facebook) && !sent ? (
        <>
          <div className="flex items-center gap-4">
            <Divider width="full" className="flex-1" />
            <span className="font-sans text-xs uppercase tracking-widest text-foreground/50">
              oder
            </span>
            <Divider width="full" className="flex-1" />
          </div>
          <div className="flex flex-col gap-3">
            {providers.google ? (
              <button
                type="button"
                onClick={() => signIn('google', { callbackUrl })}
                className="inline-flex min-h-[48px] items-center justify-center gap-3 rounded-sm border border-bordeaux-light/25 bg-[#0c0c0c] px-6 font-sans text-sm text-foreground transition hover:border-bordeaux-light/60 hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Mit Google anmelden
              </button>
            ) : null}
            {providers.facebook ? (
              <button
                type="button"
                onClick={() => signIn('facebook', { callbackUrl })}
                className="inline-flex min-h-[48px] items-center justify-center gap-3 rounded-sm border border-bordeaux-light/25 bg-[#0c0c0c] px-6 font-sans text-sm text-foreground transition hover:border-bordeaux-light/60 hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Mit Facebook anmelden
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      <p className="text-center font-sans text-sm text-foreground/60">
        Noch kein Konto?{' '}
        <Link href="/registrieren" className="text-bordeaux-light hover:underline">
          Jetzt registrieren
        </Link>
      </p>
    </div>
  )
}

function mapAuthError(error: string): string {
  switch (error) {
    case 'CredentialsSignin':
      return 'E-Mail oder Passwort ungültig.'
    case 'OAuthAccountNotLinked':
      return 'Diese E-Mail ist bereits mit einer anderen Anmelde-Methode verknüpft.'
    case 'AccessDenied':
      return 'Zugriff verweigert.'
    case 'Verification':
      return 'Dieser Link ist abgelaufen oder wurde bereits verwendet.'
    default:
      return 'Anmeldung fehlgeschlagen. Bitte versuchen Sie es erneut.'
  }
}
