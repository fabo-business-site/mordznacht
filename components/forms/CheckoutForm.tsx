'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

type Props = {
  eventId: string
  eventName: string
  preisProPerson: number
  maxTickets: number
}

function chf(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

type GutscheinState =
  | { state: 'idle' }
  | { state: 'pending' }
  | { state: 'ok'; code: string; restwert: number }
  | { state: 'error'; reason: string }

export function CheckoutForm({
  eventId,
  eventName,
  preisProPerson,
  maxTickets,
}: Props) {
  const router = useRouter()
  const [vorname, setVorname] = useState('')
  const [nachname, setNachname] = useState('')
  const [email, setEmail] = useState('')
  const [telefon, setTelefon] = useState('')
  const [anzahl, setAnzahl] = useState('2')
  const [veg, setVeg] = useState('0')
  const [alg, setAlg] = useState('0')
  const [allergieNotiz, setAllergieNotiz] = useState('')
  const [zahlung, setZahlung] = useState<'stripe' | 'llb'>('stripe')
  const [agb, setAgb] = useState(false)
  const [newsletter, setNewsletter] = useState(false)
  const [website, setWebsite] = useState('')
  const [gutscheinCode, setGutscheinCode] = useState('')
  const [gutschein, setGutschein] = useState<GutscheinState>({ state: 'idle' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const n = Math.max(1, Math.min(maxTickets, parseInt(anzahl, 10) || 0))
  const vegN = Math.max(0, parseInt(veg, 10) || 0)
  const algN = Math.max(0, parseInt(alg, 10) || 0)
  const stdN = Math.max(0, n - vegN - algN)
  const gesamtpreis = Math.round(preisProPerson * n * 100) / 100
  const abzug =
    gutschein.state === 'ok' ? Math.min(gutschein.restwert, gesamtpreis) : 0
  const endbetrag = Math.max(0, Math.round((gesamtpreis - abzug) * 100) / 100)

  async function pruefeGutschein() {
    if (!gutscheinCode.trim()) return
    setGutschein({ state: 'pending' })
    try {
      const res = await fetch('/api/gutschein/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: gutscheinCode.trim() }),
      })
      const data = (await res.json()) as
        | { ok: true; code: string; restwert: number }
        | { ok: false; reason: string }
      if (data.ok) {
        setGutschein({ state: 'ok', code: data.code, restwert: data.restwert })
      } else {
        setGutschein({ state: 'error', reason: data.reason })
      }
    } catch {
      setGutschein({ state: 'error', reason: 'Netzwerkfehler.' })
    }
  }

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
    if (n < 1) local.anzahl = 'Mindestens 1 Ticket.'
    if (stdN + vegN + algN !== n) local.anzahl = 'Menü-Auswahl stimmt nicht.'
    if (!agb) local.agb = 'Bitte AGB akzeptieren.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/checkout/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId,
            vorname,
            nachname,
            email,
            telefon,
            anzahlTickets: n,
            anzahlStandard: stdN,
            anzahlVegetarisch: vegN,
            anzahlAllergie: algN,
            allergieNotiz,
            gutscheinCode:
              gutschein.state === 'ok' ? gutschein.code : undefined,
            zahlungsmethode: zahlung,
            newsletterAngemeldet: newsletter,
            agb: true,
            website,
          }),
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
            fields?: FieldErrors
          }
          if (data.fields) setErrors(data.fields)
          setGlobalError(data.error ?? 'Buchung fehlgeschlagen.')
          return
        }
        const data = (await res.json()) as { next?: string }
        if (data.next) {
          // Stripe-URL ist absolut → externer Redirect via window.location.
          // Interne Pfade laufen via Router, damit Loading-States erhalten bleiben.
          if (/^https?:\/\//.test(data.next)) {
            window.location.href = data.next
          } else {
            router.push(data.next)
          }
        }
      } catch {
        setGlobalError('Netzwerkfehler. Bitte später erneut versuchen.')
      }
    })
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

      <div className="rounded-sm border border-bordeaux-light/20 bg-[#101010] p-4">
        <p className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          Buchung für
        </p>
        <p className="mt-1 font-serif text-lg text-foreground">{eventName}</p>
        <p className="mt-1 font-sans text-sm text-foreground/70">
          {chf(preisProPerson)} pro Person · max. {maxTickets} pro Buchung
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-sm border border-bordeaux-light/10 bg-[#101010] px-4 py-3 font-sans text-xs text-foreground/60">
        <span className="flex items-center gap-1.5">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 text-bordeaux-light"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z"
              clipRule="evenodd"
            />
          </svg>
          Sichere Zahlung via Stripe
        </span>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">
          Deine Daten werden verschlüsselt übertragen
        </span>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Vorname" htmlFor="c-vorname" required error={errors.vorname}>
          <Input
            id="c-vorname"
            value={vorname}
            onChange={(e) => setVorname(e.target.value)}
            autoComplete="given-name"
            required
            error={!!errors.vorname}
          />
        </FormField>
        <FormField label="Nachname" htmlFor="c-nachname" required error={errors.nachname}>
          <Input
            id="c-nachname"
            value={nachname}
            onChange={(e) => setNachname(e.target.value)}
            autoComplete="family-name"
            required
            error={!!errors.nachname}
          />
        </FormField>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="E-Mail" htmlFor="c-email" required error={errors.email}>
          <Input
            id="c-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            error={!!errors.email}
          />
        </FormField>
        <FormField label="Telefon" htmlFor="c-telefon" required error={errors.telefon}>
          <Input
            id="c-telefon"
            type="tel"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            autoComplete="tel"
            required
            error={!!errors.telefon}
          />
        </FormField>
      </div>

      <FormField
        label="Anzahl Tickets"
        htmlFor="c-anzahl"
        required
        error={errors.anzahl}
        hint={`Maximal ${maxTickets} Tickets pro Buchung.`}
      >
        <Input
          id="c-anzahl"
          type="number"
          min={1}
          max={maxTickets}
          value={anzahl}
          onChange={(e) => setAnzahl(e.target.value)}
          required
          error={!!errors.anzahl}
        />
      </FormField>

      <fieldset className="grid gap-4 rounded-sm border border-bordeaux-light/15 p-4 sm:grid-cols-3">
        <legend className="px-2 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          Menü-Verteilung
        </legend>
        <FormField label="Standard" htmlFor="c-std">
          <Input
            id="c-std"
            type="number"
            min={0}
            max={n}
            value={stdN}
            readOnly
          />
        </FormField>
        <FormField label="Vegetarisch" htmlFor="c-veg">
          <Input
            id="c-veg"
            type="number"
            min={0}
            max={n}
            value={veg}
            onChange={(e) => setVeg(e.target.value)}
          />
        </FormField>
        <FormField label="Allergie" htmlFor="c-alg">
          <Input
            id="c-alg"
            type="number"
            min={0}
            max={n}
            value={alg}
            onChange={(e) => setAlg(e.target.value)}
          />
        </FormField>
      </fieldset>

      {algN > 0 ? (
        <FormField
          label="Allergie-Notiz"
          htmlFor="c-allergie"
          hint="Bitte Allergien und besondere Wünsche beschreiben."
        >
          <textarea
            id="c-allergie"
            value={allergieNotiz}
            onChange={(e) => setAllergieNotiz(e.target.value)}
            rows={3}
            maxLength={2000}
            className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          />
        </FormField>
      ) : null}

      <FormField label="Gutschein-Code (optional)" htmlFor="c-gutschein">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="c-gutschein"
            value={gutscheinCode}
            onChange={(e) => {
              setGutscheinCode(e.target.value)
              setGutschein({ state: 'idle' })
            }}
            placeholder="MZN-XXXX-XXXX"
          />
          <button
            type="button"
            onClick={pruefeGutschein}
            disabled={gutschein.state === 'pending' || !gutscheinCode.trim()}
            className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10 disabled:opacity-50"
          >
            {gutschein.state === 'pending' ? 'Prüfe …' : 'Prüfen'}
          </button>
        </div>
        {gutschein.state === 'ok' ? (
          <p className="mt-2 font-sans text-xs text-bordeaux-light">
            Gutschein gültig — Restguthaben {chf(gutschein.restwert)}
          </p>
        ) : null}
        {gutschein.state === 'error' ? (
          <p className="mt-2 font-sans text-xs text-bordeaux-light">
            {gutschein.reason}
          </p>
        ) : null}
      </FormField>

      <fieldset className="grid gap-3 rounded-sm border border-bordeaux-light/15 p-4">
        <legend className="px-2 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          Zahlungsmethode
        </legend>
        <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
          <input
            type="radio"
            name="zahlung"
            value="stripe"
            checked={zahlung === 'stripe'}
            onChange={() => setZahlung('stripe')}
            className="mt-1 h-5 w-5 accent-gold"
          />
          <span>
            <strong className="text-foreground">Karte (Stripe)</strong> —
            Visa, Mastercard, TWINT. Sofortige Bestätigung.
          </span>
        </label>
        <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
          <input
            type="radio"
            name="zahlung"
            value="llb"
            checked={zahlung === 'llb'}
            onChange={() => setZahlung('llb')}
            className="mt-1 h-5 w-5 accent-gold"
          />
          <span>
            <strong className="text-foreground">Banküberweisung (LLB)</strong> —
            IBAN-Überweisung mit Referenz. Bestätigung nach Zahlungseingang.
          </span>
        </label>
      </fieldset>

      <div className="rounded-sm border border-bordeaux-light/20 bg-[#101010] p-4 font-sans text-sm">
        <div className="flex items-center justify-between text-foreground/80">
          <span>Tickets ({n} × {chf(preisProPerson)})</span>
          <span>{chf(gesamtpreis)}</span>
        </div>
        {abzug > 0 ? (
          <div className="mt-1 flex items-center justify-between text-bordeaux-light">
            <span>Gutschein-Abzug</span>
            <span>− {chf(abzug)}</span>
          </div>
        ) : null}
        <div className="mt-2 flex items-center justify-between border-t border-bordeaux-light/15 pt-2 text-base font-medium text-foreground">
          <span>Total</span>
          <span>{chf(endbetrag)}</span>
        </div>
      </div>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={agb}
          onChange={(e) => setAgb(e.target.checked)}
          required
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>
          Ich akzeptiere die{' '}
          <a href="/agb" className="text-bordeaux-light hover:underline">
            AGB
          </a>{' '}
          und die{' '}
          <a href="/stornierung" className="text-bordeaux-light hover:underline">
            Stornierungsbedingungen
          </a>
          . <span className="text-bordeaux-light">*</span>
        </span>
      </label>
      {errors.agb ? (
        <p role="alert" className="-mt-4 font-sans text-xs text-bordeaux-light">
          {errors.agb}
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
          Newsletter abonnieren — neue Termine und Angebote per Mail.
          Abmeldung jederzeit möglich.
        </span>
      </label>

      <div className="hidden" aria-hidden="true">
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <p className="text-center font-sans text-xs text-foreground/50">
        Deine Plätze werden für 30 Minuten reserviert.
      </p>

      <Button type="submit" disabled={pending} size="lg" fullWidth>
        {pending ? 'Wird verarbeitet …' : `Jetzt buchen — ${chf(endbetrag)}`}
      </Button>
    </form>
  )
}
