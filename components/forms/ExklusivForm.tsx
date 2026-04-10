'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

const ANLASS = [
  'Firmenanlass / Teambuilding',
  'Geburtstag / Jubiläum',
  'Junggesellinnenabschied',
  'Weihnachtsfeier',
  'Privat-Event',
  'Sonstiges',
] as const

const BUDGET = [
  'Unter CHF 2.000',
  'CHF 2.000 – 5.000',
  'CHF 5.000 – 10.000',
  'Über CHF 10.000',
  'Noch nicht definiert',
] as const

const QUELLEN = [
  'Google / Internet',
  'Instagram / Facebook',
  'Empfehlung',
  'Zeitungsartikel',
  'War bereits Gast',
  'Sonstiges',
] as const

type FieldErrors = Record<string, string | undefined>

export function ExklusivForm() {
  const [vorname, setVorname] = useState('')
  const [nachname, setNachname] = useState('')
  const [firma, setFirma] = useState('')
  const [email, setEmail] = useState('')
  const [telefon, setTelefon] = useState('')
  const [anlass, setAnlass] = useState<(typeof ANLASS)[number]>(ANLASS[0])
  const [stueck, setStueck] = useState('')
  const [restaurant, setRestaurant] = useState('')
  const [von, setVon] = useState('')
  const [bis, setBis] = useState('')
  const [anzahl, setAnzahl] = useState('30')
  const [budget, setBudget] = useState<(typeof BUDGET)[number] | ''>('')
  const [wuensche, setWuensche] = useState('')
  const [quelle, setQuelle] = useState<(typeof QUELLEN)[number] | ''>('')
  const [datenschutz, setDatenschutz] = useState(false)
  const [website, setWebsite] = useState('')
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
    if (telefon.trim().length < 5) local.telefon = 'Bitte Telefon angeben.'
    const n = parseInt(anzahl, 10)
    if (!Number.isFinite(n) || n < 1)
      local.anzahlGaeste = 'Bitte Anzahl Gäste angeben.'
    if (!datenschutz) local.datenschutz = 'Bitte Datenschutz bestätigen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/exklusiv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vorname,
            nachname,
            firma,
            email,
            telefon,
            anlass,
            stueckPraeferenz: stueck,
            restaurantPraeferenz: restaurant,
            zeitraumVon: von,
            zeitraumBis: bis,
            anzahlGaeste: n,
            budget: budget || undefined,
            besondereWuensche: wuensche,
            quelle: quelle || undefined,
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
          setGlobalError(data.error ?? 'Senden fehlgeschlagen.')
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
          Anfrage erhalten!
        </h2>
        <p className="font-sans text-foreground/80">
          Wir haben deine Exklusiv-Anfrage erhalten und melden uns innerhalb
          von 2 Werktagen persönlich bei dir.
        </p>
      </div>
    )
  }

  return (
    <form
      id="exklusiv-formular"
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
        <FormField label="Vorname" htmlFor="e-vorname" required error={errors.vorname}>
          <Input
            id="e-vorname"
            value={vorname}
            onChange={(ev) => setVorname(ev.target.value)}
            autoComplete="given-name"
            required
            error={!!errors.vorname}
          />
        </FormField>
        <FormField label="Nachname" htmlFor="e-nachname" required error={errors.nachname}>
          <Input
            id="e-nachname"
            value={nachname}
            onChange={(ev) => setNachname(ev.target.value)}
            autoComplete="family-name"
            required
            error={!!errors.nachname}
          />
        </FormField>
      </div>

      <FormField label="Firma / Organisation (optional)" htmlFor="e-firma">
        <Input
          id="e-firma"
          value={firma}
          onChange={(ev) => setFirma(ev.target.value)}
          autoComplete="organization"
        />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="E-Mail" htmlFor="e-email" required error={errors.email}>
          <Input
            id="e-email"
            type="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            autoComplete="email"
            required
            error={!!errors.email}
          />
        </FormField>
        <FormField label="Telefon" htmlFor="e-telefon" required error={errors.telefon}>
          <Input
            id="e-telefon"
            type="tel"
            value={telefon}
            onChange={(ev) => setTelefon(ev.target.value)}
            autoComplete="tel"
            required
            error={!!errors.telefon}
          />
        </FormField>
      </div>

      <FormField label="Anlass" htmlFor="e-anlass" required>
        <select
          id="e-anlass"
          value={anlass}
          onChange={(ev) => setAnlass(ev.target.value as (typeof ANLASS)[number])}
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          {ANLASS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="Gewünschtes Stück (optional)"
        htmlFor="e-stueck"
        hint="z.B. 'Alphütte des Wahnsinns' oder 'offen'"
      >
        <Input
          id="e-stueck"
          value={stueck}
          onChange={(ev) => setStueck(ev.target.value)}
        />
      </FormField>

      <FormField
        label="Gewünschtes Restaurant (optional)"
        htmlFor="e-restaurant"
        hint="Falls ihr ein bestimmtes Partner-Restaurant im Kopf habt."
      >
        <Input
          id="e-restaurant"
          value={restaurant}
          onChange={(ev) => setRestaurant(ev.target.value)}
        />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Zeitraum von" htmlFor="e-von">
          <Input
            id="e-von"
            type="date"
            value={von}
            onChange={(ev) => setVon(ev.target.value)}
          />
        </FormField>
        <FormField label="Zeitraum bis" htmlFor="e-bis">
          <Input
            id="e-bis"
            type="date"
            value={bis}
            onChange={(ev) => setBis(ev.target.value)}
          />
        </FormField>
      </div>

      <FormField
        label="Anzahl Gäste"
        htmlFor="e-anzahl"
        required
        error={errors.anzahlGaeste}
      >
        <Input
          id="e-anzahl"
          type="number"
          min={1}
          max={500}
          value={anzahl}
          onChange={(ev) => setAnzahl(ev.target.value)}
          required
          error={!!errors.anzahlGaeste}
        />
      </FormField>

      <FormField label="Budget (optional)" htmlFor="e-budget">
        <select
          id="e-budget"
          value={budget}
          onChange={(ev) => setBudget(ev.target.value as (typeof BUDGET)[number] | '')}
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <option value="">— optional —</option>
          {BUDGET.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Besondere Wünsche (optional)" htmlFor="e-wuensche">
        <textarea
          id="e-wuensche"
          value={wuensche}
          onChange={(ev) => setWuensche(ev.target.value)}
          rows={4}
          maxLength={2000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <FormField label="Wie hast du von uns erfahren? (optional)" htmlFor="e-quelle">
        <select
          id="e-quelle"
          value={quelle}
          onChange={(ev) => setQuelle(ev.target.value as (typeof QUELLEN)[number] | '')}
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <option value="">— optional —</option>
          {QUELLEN.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </select>
      </FormField>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={datenschutz}
          onChange={(ev) => setDatenschutz(ev.target.checked)}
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

      <div className="hidden" aria-hidden="true">
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(ev) => setWebsite(ev.target.value)}
        />
      </div>

      <Button type="submit" disabled={pending} size="lg" fullWidth>
        {pending ? 'Wird gesendet …' : 'Exklusiv-Anfrage senden'}
      </Button>
    </form>
  )
}
