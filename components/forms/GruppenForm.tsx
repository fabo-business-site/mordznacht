'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

const ANLASS = [
  'Firmenanlass / Teambuilding',
  'Geburtstag / Jubiläum',
  'Vereinsanlass',
  'Junggesellinnenabschied',
  'Sonstiges',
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

export function GruppenForm() {
  const [vorname, setVorname] = useState('')
  const [nachname, setNachname] = useState('')
  const [firma, setFirma] = useState('')
  const [email, setEmail] = useState('')
  const [telefon, setTelefon] = useState('')
  const [anlass, setAnlass] = useState<(typeof ANLASS)[number]>(ANLASS[0])
  const [stueck, setStueck] = useState('')
  const [von, setVon] = useState('')
  const [bis, setBis] = useState('')
  const [anzahl, setAnzahl] = useState('10')
  const [menu, setMenu] = useState('')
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
    if (!Number.isFinite(n) || n < 10)
      local.anzahlPersonen = 'Mindestens 10 Personen.'
    if (!datenschutz) local.datenschutz = 'Bitte Datenschutz bestätigen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/gruppen', {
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
            zeitraumVon: von,
            zeitraumBis: bis,
            anzahlPersonen: n,
            menuPraeferenzen: menu,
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
          Wir haben deine Gruppenanfrage erhalten und melden uns innerhalb
          von 2 Werktagen bei dir mit einem konkreten Vorschlag.
        </p>
      </div>
    )
  }

  return (
    <form
      id="gruppen-formular"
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
        <FormField label="Vorname" htmlFor="g-vorname" required error={errors.vorname}>
          <Input
            id="g-vorname"
            value={vorname}
            onChange={(e) => setVorname(e.target.value)}
            autoComplete="given-name"
            required
            error={!!errors.vorname}
          />
        </FormField>
        <FormField label="Nachname" htmlFor="g-nachname" required error={errors.nachname}>
          <Input
            id="g-nachname"
            value={nachname}
            onChange={(e) => setNachname(e.target.value)}
            autoComplete="family-name"
            required
            error={!!errors.nachname}
          />
        </FormField>
      </div>

      <FormField label="Firma / Organisation (optional)" htmlFor="g-firma">
        <Input
          id="g-firma"
          value={firma}
          onChange={(e) => setFirma(e.target.value)}
          autoComplete="organization"
        />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="E-Mail" htmlFor="g-email" required error={errors.email}>
          <Input
            id="g-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            error={!!errors.email}
          />
        </FormField>
        <FormField label="Telefon" htmlFor="g-telefon" required error={errors.telefon}>
          <Input
            id="g-telefon"
            type="tel"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            autoComplete="tel"
            required
            error={!!errors.telefon}
          />
        </FormField>
      </div>

      <FormField label="Anlass" htmlFor="g-anlass" required>
        <select
          id="g-anlass"
          value={anlass}
          onChange={(e) => setAnlass(e.target.value as (typeof ANLASS)[number])}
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
        htmlFor="g-stueck"
        hint="z.B. 'Alphütte des Wahnsinns' oder 'offen'"
      >
        <Input
          id="g-stueck"
          value={stueck}
          onChange={(e) => setStueck(e.target.value)}
        />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Zeitraum von" htmlFor="g-von">
          <Input
            id="g-von"
            type="date"
            value={von}
            onChange={(e) => setVon(e.target.value)}
          />
        </FormField>
        <FormField label="Zeitraum bis" htmlFor="g-bis">
          <Input
            id="g-bis"
            type="date"
            value={bis}
            onChange={(e) => setBis(e.target.value)}
          />
        </FormField>
      </div>

      <FormField
        label="Anzahl Personen"
        htmlFor="g-anzahl"
        required
        error={errors.anzahlPersonen}
        hint="Minimum 10 Personen."
      >
        <Input
          id="g-anzahl"
          type="number"
          min={10}
          max={500}
          value={anzahl}
          onChange={(e) => setAnzahl(e.target.value)}
          required
          error={!!errors.anzahlPersonen}
        />
      </FormField>

      <FormField
        label="Menü-Präferenzen (optional)"
        htmlFor="g-menu"
        hint="z.B. 5 vegetarisch, 2 vegan, Allergien..."
      >
        <textarea
          id="g-menu"
          value={menu}
          onChange={(e) => setMenu(e.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <FormField label="Besondere Wünsche (optional)" htmlFor="g-wuensche">
        <textarea
          id="g-wuensche"
          value={wuensche}
          onChange={(e) => setWuensche(e.target.value)}
          rows={3}
          maxLength={2000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <FormField label="Wie hast du von uns erfahren? (optional)" htmlFor="g-quelle">
        <select
          id="g-quelle"
          value={quelle}
          onChange={(e) => setQuelle(e.target.value as (typeof QUELLEN)[number] | '')}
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

      <div className="hidden" aria-hidden="true">
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <Button type="submit" disabled={pending} size="lg" fullWidth>
        {pending ? 'Wird gesendet …' : 'Anfrage senden'}
      </Button>
    </form>
  )
}
