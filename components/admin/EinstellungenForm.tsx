'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type NumberKey =
  | 'storno_frist_stunden'
  | 'umbuchung_frist_stunden'
  | 'bearbeitungsgebuehr'
  | 'mindestbelegung_warnschwelle_tage'
  | 'warteliste_frist_stunden'
  | 'warteliste_knapp_schwelle'
  | 'scanner_auto_weiter_sekunden'

type BooleanKey =
  | 'stripe_gebuehr_abziehen'
  | 'gutschein_option_aktiv'
  | 'geldrueck_option_aktiv'
  | 'scanner_ton_aktiv'
  | 'scanner_vibration_aktiv'

type AllKey = NumberKey | BooleanKey

const NUMBER_FIELDS: {
  key: NumberKey
  label: string
  hint?: string
  step?: string
  min?: number
}[] = [
  {
    key: 'storno_frist_stunden',
    label: 'Storno-Frist (Stunden)',
    hint: 'Bis wie viele Stunden vor Event kann storniert werden.',
    min: 0,
  },
  {
    key: 'umbuchung_frist_stunden',
    label: 'Umbuchungs-Frist (Stunden)',
    min: 0,
  },
  {
    key: 'bearbeitungsgebuehr',
    label: 'Bearbeitungsgebühr (CHF)',
    step: '0.01',
    min: 0,
  },
  {
    key: 'mindestbelegung_warnschwelle_tage',
    label: 'Warnschwelle Mindestbelegung (Tage)',
    hint: 'Ab wann warnen, wenn Mindestbelegung nicht erreicht ist.',
    min: 0,
  },
  {
    key: 'warteliste_frist_stunden',
    label: 'Warteliste-Antwortfrist (Stunden)',
    min: 0,
  },
  {
    key: 'warteliste_knapp_schwelle',
    label: 'Warteliste „knapp" ab Plätzen',
    min: 0,
  },
  {
    key: 'scanner_auto_weiter_sekunden',
    label: 'Scanner Auto-Weiter (Sekunden)',
    min: 0,
  },
]

const BOOLEAN_FIELDS: { key: BooleanKey; label: string; hint?: string }[] = [
  {
    key: 'stripe_gebuehr_abziehen',
    label: 'Stripe-Gebühren bei Rückerstattung abziehen',
  },
  { key: 'gutschein_option_aktiv', label: 'Gutschein-Option anbieten' },
  { key: 'geldrueck_option_aktiv', label: 'Geld-Zurück-Option anbieten' },
  { key: 'scanner_ton_aktiv', label: 'Scanner-Ton aktiv' },
  { key: 'scanner_vibration_aktiv', label: 'Scanner-Vibration aktiv' },
]

const SECTIONS: { title: string; keys: AllKey[] }[] = [
  {
    title: 'Storno & Umbuchung',
    keys: [
      'storno_frist_stunden',
      'umbuchung_frist_stunden',
      'bearbeitungsgebuehr',
      'stripe_gebuehr_abziehen',
      'gutschein_option_aktiv',
      'geldrueck_option_aktiv',
    ],
  },
  {
    title: 'Mindestbelegung & Warteliste',
    keys: [
      'mindestbelegung_warnschwelle_tage',
      'warteliste_frist_stunden',
      'warteliste_knapp_schwelle',
    ],
  },
  {
    title: 'Scanner',
    keys: [
      'scanner_ton_aktiv',
      'scanner_vibration_aktiv',
      'scanner_auto_weiter_sekunden',
    ],
  },
]

function isBooleanKey(k: string): k is BooleanKey {
  return BOOLEAN_FIELDS.some((f) => f.key === k)
}

export function EinstellungenForm({
  initial,
}: {
  initial: Record<string, string>
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState<Record<string, string>>({ ...initial })
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const numberMeta = useMemo(
    () => new Map(NUMBER_FIELDS.map((f) => [f.key as string, f])),
    [],
  )
  const booleanMeta = useMemo(
    () => new Map(BOOLEAN_FIELDS.map((f) => [f.key as string, f])),
    [],
  )

  function setValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    const changed: Record<string, string> = {}
    for (const [key, value] of Object.entries(values)) {
      if (initial[key] !== value) changed[key] = value
    }
    if (Object.keys(changed).length === 0) {
      setSuccess('Keine Änderungen.')
      return
    }
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/einstellungen', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: changed }),
        })
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Speichern fehlgeschlagen.')
          return
        }
        setSuccess(
          `${Object.keys(changed).length} Einstellung(en) gespeichert.`,
        )
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-6">
      {SECTIONS.map((section) => (
        <section
          key={section.title}
          className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5"
        >
          <h2 className="mb-4 font-display text-xl text-foreground">
            {section.title}
          </h2>
          <div className="flex flex-col gap-4">
            {section.keys.map((key) => {
              if (isBooleanKey(key)) {
                const meta = booleanMeta.get(key)!
                const checked =
                  (values[key] ?? 'false').toLowerCase() === 'true'
                return (
                  <label
                    key={key}
                    className="flex items-start gap-3 rounded-sm border border-bordeaux-light/10 bg-[#141414] px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setValue(key, e.target.checked ? 'true' : 'false')
                      }
                      className="mt-0.5 h-4 w-4 accent-gold"
                    />
                    <div>
                      <div className="font-sans text-foreground">
                        {meta.label}
                      </div>
                      {meta.hint ? (
                        <div className="font-sans text-xs text-foreground/50">
                          {meta.hint}
                        </div>
                      ) : null}
                    </div>
                  </label>
                )
              }
              const meta = numberMeta.get(key)!
              return (
                <div key={key} className="flex flex-col gap-1">
                  <label
                    htmlFor={`einst-${key}`}
                    className="font-sans text-xs uppercase tracking-wider text-foreground/60"
                  >
                    {meta.label}
                  </label>
                  <input
                    id={`einst-${key}`}
                    type="number"
                    step={meta.step ?? '1'}
                    min={meta.min}
                    value={values[key] ?? ''}
                    onChange={(e) => setValue(key, e.target.value)}
                    className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-mono text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
                  />
                  {meta.hint ? (
                    <span className="font-sans text-xs text-foreground/40">
                      {meta.hint}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        </section>
      ))}

      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-sm border border-green-600/40 bg-green-900/20 p-3 font-sans text-sm text-green-300">
          {success}
        </div>
      ) : null}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-sm border border-bordeaux-light/50 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20 disabled:opacity-50"
        >
          {pending ? 'Speichert …' : 'Einstellungen speichern'}
        </button>
      </div>
    </form>
  )
}
