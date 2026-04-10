'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

export function KontaktForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [telefon, setTelefon] = useState('')
  const [betreff, setBetreff] = useState('')
  const [nachricht, setNachricht] = useState('')
  const [newsletter, setNewsletter] = useState(false)
  const [website, setWebsite] = useState('') // honeypot
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (name.trim().length < 2) local.name = 'Bitte Namen angeben.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      local.email = 'Ungültige E-Mail.'
    if (nachricht.trim().length < 10)
      local.nachricht = 'Bitte mindestens 10 Zeichen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/kontakt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            telefon,
            betreff,
            nachricht,
            newsletter,
            website,
          }),
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
            fields?: FieldErrors
          }
          if (data.fields) setErrors(data.fields)
          setGlobalError(
            data.error ?? 'Senden fehlgeschlagen. Bitte später erneut versuchen.',
          )
          return
        }
        setSent(true)
        setName('')
        setEmail('')
        setTelefon('')
        setBetreff('')
        setNachricht('')
        setNewsletter(false)
      } catch {
        setGlobalError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
  }

  if (sent) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-gold/30 bg-[#0c0c0c] p-8 text-center"
      >
        <h2 className="mb-3 font-serif text-2xl text-gold">Nachricht erhalten.</h2>
        <p className="font-sans text-foreground/80">
          Danke für deine Nachricht. Wir melden uns so bald wie möglich bei dir.
        </p>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-2xl border border-gold/15 bg-[#0c0c0c] p-6 sm:p-8"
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
        <FormField label="Name" htmlFor="k-name" required error={errors.name}>
          <Input
            id="k-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
            error={!!errors.name}
          />
        </FormField>
        <FormField
          label="E-Mail"
          htmlFor="k-email"
          required
          error={errors.email}
        >
          <Input
            id="k-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            error={!!errors.email}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Telefon" htmlFor="k-telefon" error={errors.telefon}>
          <Input
            id="k-telefon"
            type="tel"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            autoComplete="tel"
          />
        </FormField>
        <FormField label="Betreff" htmlFor="k-betreff" error={errors.betreff}>
          <Input
            id="k-betreff"
            value={betreff}
            onChange={(e) => setBetreff(e.target.value)}
          />
        </FormField>
      </div>

      <FormField
        label="Nachricht"
        htmlFor="k-nachricht"
        required
        error={errors.nachricht}
      >
        <textarea
          id="k-nachricht"
          value={nachricht}
          onChange={(e) => setNachricht(e.target.value)}
          required
          rows={6}
          className={`w-full rounded-sm border bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground placeholder:text-foreground/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
            errors.nachricht
              ? 'border-bordeaux-light'
              : 'border-gold/20 focus:border-gold/60'
          }`}
        />
      </FormField>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={newsletter}
          onChange={(e) => setNewsletter(e.target.checked)}
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Ja, ich möchte den Mord&apos;Z&apos;Nacht Newsletter abonnieren und
          über neue Termine, Stücke und Aktionen informiert werden. Abmeldung
          jederzeit möglich.
        </span>
      </label>

      {/* Honeypot — für Menschen unsichtbar */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <Button type="submit" disabled={pending} size="lg" fullWidth>
        {pending ? 'Wird gesendet …' : 'Nachricht senden'}
      </Button>
    </form>
  )
}
