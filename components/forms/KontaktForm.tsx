'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

const BETREFF_OPTIONEN = [
  'Allgemeine Anfrage',
  'Buchungsfrage',
  'Gruppen-/Firmenanlass',
  'Technisches Problem',
  'Presse / Medien',
  'Partnerschaft / Sponsoring',
  'Sonstiges',
] as const

export function KontaktForm() {
  const [anrede, setAnrede] = useState<'' | 'Herr' | 'Frau' | 'Divers'>('')
  const [vorname, setVorname] = useState('')
  const [nachname, setNachname] = useState('')
  const [email, setEmail] = useState('')
  const [telefon, setTelefon] = useState('')
  const [betreff, setBetreff] =
    useState<(typeof BETREFF_OPTIONEN)[number]>('Allgemeine Anfrage')
  const [nachricht, setNachricht] = useState('')
  const [datenschutz, setDatenschutz] = useState(false)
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
    if (vorname.trim().length < 2) local.vorname = 'Bitte Vornamen angeben.'
    if (nachname.trim().length < 2) local.nachname = 'Bitte Nachnamen angeben.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      local.email = 'Ungültige E-Mail.'
    if (nachricht.trim().length < 20)
      local.nachricht = 'Bitte mindestens 20 Zeichen.'
    if (!datenschutz)
      local.datenschutz = 'Bitte Datenschutz bestätigen.'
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
            anrede: anrede || undefined,
            vorname,
            nachname,
            email,
            telefon,
            betreff,
            nachricht,
            datenschutz: true,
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
      } catch {
        setGlobalError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
  }

  if (sent) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-bordeaux-light/30 bg-[#0c0c0c] p-8 text-center"
      >
        <h2 className="mb-3 font-serif text-2xl text-bordeaux-light">
          Vielen Dank für deine Nachricht!
        </h2>
        <p className="font-sans text-foreground/80">
          Wir melden uns in der Regel innerhalb von 1–2 Werktagen bei dir.
        </p>
      </div>
    )
  }

  return (
    <form
      id="kontakt-formular"
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 sm:p-8"
    >
      {globalError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {globalError}
        </div>
      ) : null}

      <FormField label="Anrede" htmlFor="k-anrede">
        <select
          id="k-anrede"
          value={anrede}
          onChange={(e) =>
            setAnrede(e.target.value as '' | 'Herr' | 'Frau' | 'Divers')
          }
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <option value="">— optional —</option>
          <option value="Herr">Herr</option>
          <option value="Frau">Frau</option>
          <option value="Divers">Divers</option>
        </select>
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Vorname" htmlFor="k-vorname" required error={errors.vorname}>
          <Input
            id="k-vorname"
            value={vorname}
            onChange={(e) => setVorname(e.target.value)}
            required
            autoComplete="given-name"
            error={!!errors.vorname}
          />
        </FormField>
        <FormField label="Nachname" htmlFor="k-nachname" required error={errors.nachname}>
          <Input
            id="k-nachname"
            value={nachname}
            onChange={(e) => setNachname(e.target.value)}
            required
            autoComplete="family-name"
            error={!!errors.nachname}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="E-Mail" htmlFor="k-email" required error={errors.email}>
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
        <FormField label="Telefon" htmlFor="k-telefon" error={errors.telefon}>
          <Input
            id="k-telefon"
            type="tel"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            autoComplete="tel"
          />
        </FormField>
      </div>

      <FormField label="Betreff" htmlFor="k-betreff" required>
        <select
          id="k-betreff"
          value={betreff}
          onChange={(e) =>
            setBetreff(e.target.value as (typeof BETREFF_OPTIONEN)[number])
          }
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          {BETREFF_OPTIONEN.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="Nachricht"
        htmlFor="k-nachricht"
        required
        error={errors.nachricht}
        hint="Mindestens 20, maximal 2000 Zeichen."
      >
        <textarea
          id="k-nachricht"
          value={nachricht}
          onChange={(e) => setNachricht(e.target.value)}
          required
          rows={6}
          maxLength={2000}
          className={`w-full rounded-sm border bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground placeholder:text-foreground/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
            errors.nachricht
              ? 'border-bordeaux-light'
              : 'border-bordeaux-light/20 focus:border-bordeaux-light/60'
          }`}
        />
      </FormField>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={datenschutz}
          onChange={(e) => setDatenschutz(e.target.checked)}
          required
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Ich habe die{' '}
          <a href="/datenschutz" className="text-bordeaux-light hover:underline">
            Datenschutzerklärung
          </a>{' '}
          gelesen und stimme der Verarbeitung meiner Daten zu.{' '}
          <span className="text-bordeaux-light">*</span>
        </span>
      </label>
      {errors.datenschutz ? (
        <p
          role="alert"
          className="-mt-4 font-sans text-xs text-bordeaux-light"
        >
          {errors.datenschutz}
        </p>
      ) : null}

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={newsletter}
          onChange={(e) => setNewsletter(e.target.checked)}
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Ja, ich möchte den Mord&apos;Z&apos;Nacht Newsletter abonnieren und
          über neue Termine informiert werden. Abmeldung jederzeit möglich.
        </span>
      </label>

      {/* Honeypot */}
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
