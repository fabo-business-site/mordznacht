'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

type Props = {
  eventId: string
  maxTickets?: number
}

export function WartelisteForm({ eventId, maxTickets = 20 }: Props) {
  const [vorname, setVorname] = useState('')
  const [nachname, setNachname] = useState('')
  const [email, setEmail] = useState('')
  const [telefon, setTelefon] = useState('')
  const [anzahlTickets, setAnzahlTickets] = useState(2)
  const [menuOptionen, setMenuOptionen] = useState('')
  const [datenschutz, setDatenschutz] = useState(false)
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
    if (anzahlTickets < 1 || anzahlTickets > maxTickets)
      local.anzahlTickets = `Zwischen 1 und ${maxTickets} Tickets.`
    if (!datenschutz) local.datenschutz = 'Bitte Datenschutz bestätigen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/warteliste/eintragen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId,
            vorname,
            nachname,
            email,
            telefon,
            anzahlTickets,
            menuOptionen,
            datenschutz: true,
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
            data.error ??
              'Eintrag fehlgeschlagen. Bitte später erneut versuchen.',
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
          Du stehst auf der Warteliste
        </h2>
        <p className="font-sans text-foreground/80">
          Wir haben dir eine Bestätigung per Mail geschickt und melden uns,
          sobald ein Platz frei wird.
        </p>
      </div>
    )
  }

  return (
    <form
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

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          label="Vorname"
          htmlFor="w-vorname"
          required
          error={errors.vorname}
        >
          <Input
            id="w-vorname"
            value={vorname}
            onChange={(e) => setVorname(e.target.value)}
            required
            autoComplete="given-name"
            error={!!errors.vorname}
          />
        </FormField>
        <FormField
          label="Nachname"
          htmlFor="w-nachname"
          required
          error={errors.nachname}
        >
          <Input
            id="w-nachname"
            value={nachname}
            onChange={(e) => setNachname(e.target.value)}
            required
            autoComplete="family-name"
            error={!!errors.nachname}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          label="E-Mail"
          htmlFor="w-email"
          required
          error={errors.email}
        >
          <Input
            id="w-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            error={!!errors.email}
          />
        </FormField>
        <FormField label="Telefon" htmlFor="w-telefon">
          <Input
            id="w-telefon"
            type="tel"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            autoComplete="tel"
          />
        </FormField>
      </div>

      <FormField
        label="Anzahl gewünschte Tickets"
        htmlFor="w-tickets"
        required
        error={errors.anzahlTickets}
      >
        <Input
          id="w-tickets"
          type="number"
          min={1}
          max={maxTickets}
          value={anzahlTickets}
          onChange={(e) => setAnzahlTickets(Number(e.target.value))}
          required
          error={!!errors.anzahlTickets}
        />
      </FormField>

      <FormField
        label="Menü-Wünsche / Allergien"
        htmlFor="w-menu"
        hint="Optional — spart Zeit, wenn dein Platz frei wird."
      >
        <textarea
          id="w-menu"
          value={menuOptionen}
          onChange={(e) => setMenuOptionen(e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground placeholder:text-foreground/40 transition-colors focus:border-bordeaux-light/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          placeholder="z. B. 1× vegetarisch, 1× glutenfrei"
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
        <p role="alert" className="-mt-4 font-sans text-xs text-bordeaux-light">
          {errors.datenschutz}
        </p>
      ) : null}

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
        {pending ? 'Wird gesendet …' : 'Auf Warteliste setzen'}
      </Button>
    </form>
  )
}
