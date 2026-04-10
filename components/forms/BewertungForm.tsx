'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'

type FieldErrors = Record<string, string | undefined>

const KATEGORIEN = [
  { key: 'sterneShow', label: 'Show / Krimi' },
  { key: 'sterneEssen', label: 'Essen' },
  { key: 'sterneService', label: 'Service' },
  { key: 'sterneGesamt', label: 'Gesamterlebnis' },
] as const

type StarKey = (typeof KATEGORIEN)[number]['key']

type Props = {
  eventId?: string
  buchungId?: string
  quelle?: 'qr_code' | 'mail' | 'dashboard'
}

function StarRow({
  value,
  onChange,
  label,
  id,
}: {
  value: number
  onChange: (n: number) => void
  label: string
  id: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-sans text-sm text-foreground/80">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        id={id}
        className="flex items-center gap-2"
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n <= value
          return (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={value === n}
              aria-label={`${n} von 5 Sternen`}
              onClick={() => onChange(n)}
              className={`h-11 w-11 rounded-sm border text-2xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                active
                  ? 'border-bordeaux-light bg-gold/10 text-bordeaux-light'
                  : 'border-bordeaux-light/20 text-foreground/40 hover:text-bordeaux-light/70'
              }`}
            >
              {active ? '★' : '☆'}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function BewertungForm({ eventId, buchungId, quelle = 'qr_code' }: Props) {
  const [sterne, setSterne] = useState<Record<StarKey, number>>({
    sterneShow: 0,
    sterneEssen: 0,
    sterneService: 0,
    sterneGesamt: 0,
  })
  const [kommentar, setKommentar] = useState('')
  const [weiterempfehlung, setWeiterempfehlung] = useState<
    '' | 'ja_definitiv' | 'eher_ja' | 'eher_nein' | 'nein'
  >('')
  const [oeffentlicherName, setOeffentlicherName] = useState('')
  const [datenschutz, setDatenschutz] = useState(false)
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()

  function setStar(key: StarKey, n: number) {
    setSterne((s) => ({ ...s, [key]: n }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    setGlobalError(null)

    const local: FieldErrors = {}
    for (const k of KATEGORIEN) {
      if (sterne[k.key] < 1) local[k.key] = 'Bitte bewerten.'
    }
    if (!datenschutz) local.datenschutz = 'Bitte Datenschutz bestätigen.'
    if (Object.keys(local).length > 0) {
      setErrors(local)
      return
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/bewertungen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId,
            buchungId,
            quelle,
            sterneShow: sterne.sterneShow,
            sterneEssen: sterne.sterneEssen,
            sterneService: sterne.sterneService,
            sterneGesamt: sterne.sterneGesamt,
            kommentar,
            weiterempfehlung: weiterempfehlung || undefined,
            oeffentlicherName,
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
          Danke für deine Bewertung!
        </h2>
        <p className="font-sans text-foreground/80">
          Dein Feedback bedeutet uns viel. Nach kurzer Prüfung erscheint deine
          Bewertung auf unserer öffentlichen Übersicht.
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
        {KATEGORIEN.map((k) => (
          <div key={k.key} className="flex flex-col gap-1">
            <StarRow
              id={`stars-${k.key}`}
              label={k.label}
              value={sterne[k.key]}
              onChange={(n) => setStar(k.key, n)}
            />
            {errors[k.key] ? (
              <p role="alert" className="font-sans text-xs text-bordeaux-light">
                {errors[k.key]}
              </p>
            ) : null}
          </div>
        ))}
      </div>

      <FormField
        label="Würdest du uns weiterempfehlen?"
        htmlFor="b-weiter"
      >
        <select
          id="b-weiter"
          value={weiterempfehlung}
          onChange={(e) =>
            setWeiterempfehlung(
              e.target.value as
                | ''
                | 'ja_definitiv'
                | 'eher_ja'
                | 'eher_nein'
                | 'nein',
            )
          }
          className="w-full min-h-[48px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <option value="">— optional —</option>
          <option value="ja_definitiv">Ja, definitiv</option>
          <option value="eher_ja">Eher ja</option>
          <option value="eher_nein">Eher nein</option>
          <option value="nein">Nein</option>
        </select>
      </FormField>

      <FormField
        label="Dein Kommentar (optional)"
        htmlFor="b-kommentar"
        hint="Was hat dir gefallen? Was können wir besser machen? Max. 2000 Zeichen."
      >
        <textarea
          id="b-kommentar"
          value={kommentar}
          onChange={(e) => setKommentar(e.target.value)}
          rows={5}
          maxLength={2000}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-4 py-3 font-sans text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
      </FormField>

      <FormField
        label="Dein Name für die öffentliche Anzeige (optional)"
        htmlFor="b-name"
        hint="Leer lassen für 'Anonym'. Nur Vorname genügt."
      >
        <Input
          id="b-name"
          value={oeffentlicherName}
          onChange={(e) => setOeffentlicherName(e.target.value)}
          maxLength={80}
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
          Ich bin einverstanden, dass mein Feedback (nach Prüfung) öffentlich
          auf der Website angezeigt werden darf.{' '}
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
        {pending ? 'Wird gesendet …' : 'Bewertung abschicken'}
      </Button>
    </form>
  )
}
