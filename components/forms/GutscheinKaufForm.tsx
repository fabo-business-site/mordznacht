'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

const STUFEN = [50, 80, 100, 150, 200, 250]

function chf(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

export function GutscheinKaufForm() {
  const [wert, setWert] = useState<number>(100)
  const [wertCustom, setWertCustom] = useState<string>('')
  const [kaeuferVorname, setKaeuferVorname] = useState('')
  const [kaeuferNachname, setKaeuferNachname] = useState('')
  const [kaeuferEmail, setKaeuferEmail] = useState('')
  const [fuerMichSelbst, setFuerMichSelbst] = useState(false)
  const [empfaengerName, setEmpfaengerName] = useState('')
  const [empfaengerEmail, setEmpfaengerEmail] = useState('')
  const [nachricht, setNachricht] = useState('')
  const [agb, setAgb] = useState(false)
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const effektiverWert =
    wertCustom.trim().length > 0
      ? Math.max(30, Math.min(1000, parseInt(wertCustom, 10) || 0))
      : wert

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    if (effektiverWert < 30)
      local.wert = 'Mindestbetrag 30 CHF.'
    if (effektiverWert > 1000) local.wert = 'Maximalbetrag 1000 CHF.'
    if (kaeuferVorname.trim().length < 2)
      local.kaeuferVorname = 'Bitte Vornamen angeben.'
    if (kaeuferNachname.trim().length < 2)
      local.kaeuferNachname = 'Bitte Nachnamen angeben.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kaeuferEmail))
      local.kaeuferEmail = 'Ungültige E-Mail.'
    if (
      !fuerMichSelbst &&
      empfaengerEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(empfaengerEmail)
    )
      local.empfaengerEmail = 'Ungültige E-Mail.'
    if (!agb) local.agb = 'Bitte AGB akzeptieren.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/gutschein/kaufen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            wert: effektiverWert,
            kaeuferVorname,
            kaeuferNachname,
            kaeuferEmail,
            empfaengerName: fuerMichSelbst
              ? undefined
              : empfaengerName || undefined,
            empfaengerEmail: fuerMichSelbst
              ? undefined
              : empfaengerEmail || undefined,
            persoenlicheNachricht: fuerMichSelbst
              ? undefined
              : nachricht || undefined,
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
          setGlobalError(data.error ?? 'Kauf fehlgeschlagen.')
          return
        }
        const data = (await res.json()) as { next?: string }
        if (data.next) {
          if (/^https?:\/\//.test(data.next)) {
            window.location.href = data.next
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

      <fieldset className="flex flex-col gap-3">
        <legend className="px-0 pb-1 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          Wert wählen
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STUFEN.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setWert(n)
                setWertCustom('')
              }}
              className={`min-h-[48px] rounded-sm border px-4 font-sans text-sm transition-colors ${
                wert === n && wertCustom.trim().length === 0
                  ? 'border-bordeaux-light bg-gold/10 text-bordeaux-light'
                  : 'border-bordeaux-light/30 text-foreground/80 hover:bg-gold/5'
              }`}
            >
              {chf(n)}
            </button>
          ))}
        </div>
        <FormField
          label="Eigener Betrag (30 – 1000 CHF)"
          htmlFor="g-custom"
          error={errors.wert}
        >
          <Input
            id="g-custom"
            type="number"
            min={30}
            max={1000}
            value={wertCustom}
            onChange={(e) => setWertCustom(e.target.value)}
            placeholder="z.B. 120"
            error={!!errors.wert}
          />
        </FormField>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          label="Dein Vorname"
          htmlFor="g-vor"
          required
          error={errors.kaeuferVorname}
        >
          <Input
            id="g-vor"
            value={kaeuferVorname}
            onChange={(e) => setKaeuferVorname(e.target.value)}
            autoComplete="given-name"
            required
            error={!!errors.kaeuferVorname}
          />
        </FormField>
        <FormField
          label="Dein Nachname"
          htmlFor="g-nach"
          required
          error={errors.kaeuferNachname}
        >
          <Input
            id="g-nach"
            value={kaeuferNachname}
            onChange={(e) => setKaeuferNachname(e.target.value)}
            autoComplete="family-name"
            required
            error={!!errors.kaeuferNachname}
          />
        </FormField>
      </div>
      <FormField
        label="Deine E-Mail"
        htmlFor="g-email"
        required
        error={errors.kaeuferEmail}
        hint="Die Bestätigung und das PDF senden wir an diese Adresse."
      >
        <Input
          id="g-email"
          type="email"
          value={kaeuferEmail}
          onChange={(e) => setKaeuferEmail(e.target.value)}
          autoComplete="email"
          required
          error={!!errors.kaeuferEmail}
        />
      </FormField>

      <label className="flex items-start gap-3 font-sans text-sm text-foreground/80">
        <input
          type="checkbox"
          checked={fuerMichSelbst}
          onChange={(e) => setFuerMichSelbst(e.target.checked)}
          className="mt-1 h-5 w-5 accent-gold"
        />
        <span>Der Gutschein ist für mich selbst — keine Empfängerangaben nötig.</span>
      </label>

      {!fuerMichSelbst ? (
        <fieldset className="flex flex-col gap-6 rounded-sm border border-bordeaux-light/15 p-4">
          <legend className="px-2 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
            Geschenk für
          </legend>
          <FormField label="Empfänger-Name" htmlFor="g-emp-name">
            <Input
              id="g-emp-name"
              value={empfaengerName}
              onChange={(e) => setEmpfaengerName(e.target.value)}
              autoComplete="name"
            />
          </FormField>
          <FormField
            label="Empfänger-E-Mail (optional)"
            htmlFor="g-emp-email"
            hint="Wenn angegeben, senden wir dem Empfänger den Gutschein direkt per Mail. Sonst bekommst nur du das PDF zum Weitergeben."
            error={errors.empfaengerEmail}
          >
            <Input
              id="g-emp-email"
              type="email"
              value={empfaengerEmail}
              onChange={(e) => setEmpfaengerEmail(e.target.value)}
              error={!!errors.empfaengerEmail}
            />
          </FormField>
          <FormField
            label="Persönliche Nachricht (optional)"
            htmlFor="g-nachricht"
            hint="Wird auf dem Gutschein abgedruckt und in der Mail zitiert."
          >
            <textarea
              id="g-nachricht"
              value={nachricht}
              onChange={(e) => setNachricht(e.target.value)}
              rows={4}
              maxLength={500}
              className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            />
          </FormField>
        </fieldset>
      ) : null}

      <div className="rounded-sm border border-bordeaux-light/20 bg-[#101010] p-4 font-sans text-sm">
        <div className="flex items-center justify-between text-foreground/80">
          <span>Gutschein-Wert</span>
          <span className="text-bordeaux-light">{chf(effektiverWert)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-bordeaux-light/15 pt-2 text-base font-medium text-foreground">
          <span>Total</span>
          <span>{chf(effektiverWert)}</span>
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
          und bestätige, dass der Kauf eines Gutscheins nicht widerrufbar ist.{' '}
          <span className="text-bordeaux-light">*</span>
        </span>
      </label>
      {errors.agb ? (
        <p role="alert" className="-mt-4 font-sans text-xs text-bordeaux-light">
          {errors.agb}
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
        {pending
          ? 'Wird verarbeitet …'
          : `Jetzt kaufen — ${chf(effektiverWert)}`}
      </Button>
    </form>
  )
}
