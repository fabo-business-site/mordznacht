'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type Props = {
  buchungId: string
  status: 'Reserviert' | 'Bezahlt' | 'Storniert' | 'Abgelaufen'
  zahlungsmethode: 'stripe' | 'llb' | null
}

/**
 * Aktionsbuttons für eine einzelne Buchung im Finanzmanager-Detail.
 *
 * - LLB bestätigen: nur sichtbar wenn Methode=llb und Status=Reserviert.
 *   Ruft /api/admin/buchungen/[id]/confirm-llb auf (existiert seit Schritt 11).
 * - Stornieren: sichtbar solange Status nicht bereits Storniert/Abgelaufen.
 *   Ruft /api/admin/buchungen/[id]/storno auf (neu in Schritt 16).
 */
export function BuchungActions({ buchungId, status, zahlungsmethode }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [llbReferenz, setLlbReferenz] = useState('')
  const [stornoGrund, setStornoGrund] = useState('')

  function handleLlbConfirm() {
    setError(null)
    setSuccess(null)
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/admin/buchungen/${buchungId}/confirm-llb`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              llbReferenz ? { llbReferenz } : {},
            ),
          },
        )
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          setError(data.error ?? 'Bestätigung fehlgeschlagen.')
          return
        }
        setSuccess('Buchung als bezahlt markiert. Tickets werden versendet.')
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  function handleStorno() {
    if (
      !window.confirm(
        'Buchung wirklich stornieren? Diese Aktion ist nicht rückgängig.',
      )
    )
      return
    setError(null)
    setSuccess(null)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/buchungen/${buchungId}/storno`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stornoGrund ? { grund: stornoGrund } : {}),
        })
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string
          }
          setError(data.error ?? 'Stornierung fehlgeschlagen.')
          return
        }
        setSuccess('Buchung wurde storniert.')
        router.refresh()
      } catch {
        setError('Netzwerkfehler.')
      }
    })
  }

  const canConfirmLlb = zahlungsmethode === 'llb' && status === 'Reserviert'
  const canStorno = status !== 'Storniert' && status !== 'Abgelaufen'

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-3 font-sans text-sm text-bordeaux-light"
        >
          {error}
        </div>
      ) : null}
      {success ? (
        <div
          role="status"
          className="rounded-sm border border-green-600/40 bg-green-900/20 p-3 font-sans text-sm text-green-300"
        >
          {success}
        </div>
      ) : null}

      {canConfirmLlb ? (
        <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-5">
          <h3 className="font-serif text-lg text-foreground">
            LLB-Zahlung bestätigen
          </h3>
          <p className="mt-1 font-sans text-sm text-foreground/60">
            Sobald der Zahlungseingang im LLB-Konto sichtbar ist, markiere die
            Buchung hier manuell als bezahlt. Tickets & PDF werden automatisch
            versendet.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={llbReferenz}
              onChange={(e) => setLlbReferenz(e.target.value)}
              placeholder="LLB-Referenz (optional)"
              className="flex-1 min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground placeholder:text-foreground/40"
            />
            <button
              type="button"
              onClick={handleLlbConfirm}
              disabled={pending}
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-green-600/40 bg-green-900/20 px-5 font-sans text-xs uppercase tracking-[0.2em] text-green-300 hover:bg-green-900/30 disabled:opacity-50"
            >
              {pending ? 'Wird bestätigt …' : 'Als bezahlt markieren'}
            </button>
          </div>
        </div>
      ) : null}

      {canStorno ? (
        <div className="rounded-2xl border border-bordeaux-light/30 bg-bordeaux/5 p-5">
          <h3 className="font-serif text-lg text-foreground">
            Buchung stornieren
          </h3>
          <p className="mt-1 font-sans text-sm text-foreground/60">
            Setzt die Buchung auf „Storniert". Das Kontingent wird NICHT
            automatisch freigegeben — passe den Event bei Bedarf separat an.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={stornoGrund}
              onChange={(e) => setStornoGrund(e.target.value)}
              placeholder="Grund (optional, wird in Notizen vermerkt)"
              className="flex-1 min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground placeholder:text-foreground/40"
            />
            <button
              type="button"
              onClick={handleStorno}
              disabled={pending}
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-5 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:bg-bordeaux/10 disabled:opacity-50"
            >
              {pending ? 'Wird storniert …' : 'Stornieren'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
