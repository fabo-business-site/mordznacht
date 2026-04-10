'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'

type EventOption = {
  id: string
  name: string | null
  datum: string
  uhrzeit: string | null
}

type ValidateResponse = {
  ok: boolean
  error?: string
  ticket?: {
    id: string
    ticketId: number | null
    buchungsnummer: string | null
    vorname: string | null
    nachname: string | null
    menuoption: 'Standard' | 'Vegetarisch' | 'Allergie'
    allergieNotiz: string | null
    status: 'Aktiv' | 'Storniert' | 'Entwertet'
    entwertetAm: string | null
  }
  event?: {
    id: string
    name: string | null
  }
  buchung?: {
    id: string
    status: string
  }
  warnings?: string[]
}

type EntwertenResponse = {
  ok: boolean
  error?: string
  alreadyEntwertet?: boolean
  ticket?: ValidateResponse['ticket']
}

// Feature-Detection für die native BarcodeDetector-API (Chrome Android,
// Edge, neuere Safari). Falls nicht vorhanden → manueller Fallback.
type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>>
}
type BarcodeDetectorCtor = new (options: {
  formats: string[]
}) => BarcodeDetectorLike

function getBarcodeDetector(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
  return w.BarcodeDetector ?? null
}

type Props = {
  events: EventOption[]
}

export function ScannerClient({ events }: Props) {
  const [expectedEventId, setExpectedEventId] = useState<string>('')
  const [manualToken, setManualToken] = useState<string>('')
  const [cameraActive, setCameraActive] = useState<boolean>(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [result, setResult] = useState<ValidateResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastScannedToken, setLastScannedToken] = useState<string>('')
  const [pendingEntwerten, startEntwerten] = useTransition()

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectorRef = useRef<BarcodeDetectorLike | null>(null)
  const rafRef = useRef<number | null>(null)
  const busyRef = useRef<boolean>(false)

  const barcodeSupported = typeof window !== 'undefined' && !!getBarcodeDetector()

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  const validateToken = useCallback(
    async (token: string) => {
      const trimmed = token.trim()
      if (!trimmed) return
      if (trimmed === lastScannedToken && result?.ticket) return
      setLastScannedToken(trimmed)
      setError(null)
      setResult(null)
      try {
        const res = await fetch('/api/admin/scanner/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: trimmed,
            expectedEventId: expectedEventId || null,
          }),
        })
        const data = (await res.json().catch(() => ({}))) as ValidateResponse
        if (!res.ok || !data.ok) {
          setError(data.error ?? 'Ticket konnte nicht geprüft werden.')
          return
        }
        setResult(data)
        // Beep / Vibration als haptisches Feedback
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate?.(50)
        }
      } catch {
        setError('Netzwerkfehler bei der Ticket-Prüfung.')
      }
    },
    [expectedEventId, lastScannedToken, result?.ticket],
  )

  const startCamera = useCallback(async () => {
    setCameraError(null)
    const Detector = getBarcodeDetector()
    if (!Detector) {
      setCameraError(
        'Dein Browser unterstützt keinen nativen QR-Scanner. Nutze die manuelle Eingabe.',
      )
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      detectorRef.current = new Detector({ formats: ['qr_code'] })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraActive(true)

      const tick = async () => {
        if (!videoRef.current || !detectorRef.current) return
        if (!busyRef.current && videoRef.current.readyState >= 2) {
          busyRef.current = true
          try {
            const codes = await detectorRef.current.detect(videoRef.current)
            if (codes.length > 0 && codes[0].rawValue) {
              const token = codes[0].rawValue
              // Nicht sofort erneut scannen desselben Tokens
              if (token !== lastScannedToken) {
                await validateToken(token)
              }
            }
          } catch {
            /* einzelner frame-Fehler ignorieren */
          } finally {
            busyRef.current = false
          }
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (err) {
      setCameraError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Kamera-Zugriff wurde abgelehnt.'
          : 'Kamera konnte nicht gestartet werden.',
      )
      stopCamera()
    }
  }, [lastScannedToken, stopCamera, validateToken])

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    void validateToken(manualToken)
  }

  function handleReset() {
    setResult(null)
    setError(null)
    setManualToken('')
    setLastScannedToken('')
  }

  function handleEntwerten() {
    if (!result?.ticket) return
    const ticketId = result.ticket.id
    startEntwerten(async () => {
      try {
        const res = await fetch('/api/admin/scanner/entwerten', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticketId }),
        })
        const data = (await res.json().catch(() => ({}))) as EntwertenResponse
        if (!res.ok || !data.ok) {
          setError(data.error ?? 'Entwertung fehlgeschlagen.')
          return
        }
        // Optimistisch den Status im UI aktualisieren
        if (data.ticket) {
          setResult({ ...result, ticket: data.ticket })
        } else {
          setResult({
            ...result,
            ticket: {
              ...result.ticket!,
              status: 'Entwertet',
              entwertetAm: new Date().toISOString(),
            },
          })
        }
      } catch {
        setError('Netzwerkfehler bei der Entwertung.')
      }
    })
  }

  const ticket = result?.ticket ?? null
  const isEntwertet = ticket?.status === 'Entwertet'
  const isStorniert = ticket?.status === 'Storniert'
  const isActive = ticket?.status === 'Aktiv'
  const hasWarnings = (result?.warnings?.length ?? 0) > 0
  const buchungOk = result?.buchung?.status === 'Bezahlt'

  return (
    <div className="flex flex-col gap-6">
      {/* Erwarteter Event */}
      <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4">
        <label
          htmlFor="expectedEvent"
          className="mb-2 block font-sans text-xs uppercase tracking-wider text-foreground/60"
        >
          Erwarteter Event (optional)
        </label>
        <select
          id="expectedEvent"
          value={expectedEventId}
          onChange={(e) => setExpectedEventId(e.target.value)}
          className="w-full rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-sans text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
        >
          <option value="">— Alle Events —</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.datum}
              {e.uhrzeit ? ` ${e.uhrzeit}` : ''} — {e.name ?? 'Event'}
            </option>
          ))}
        </select>
      </div>

      {/* Kamera */}
      <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg text-foreground">Kamera-Scanner</h2>
          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-sm border border-bordeaux-light/30 px-3 py-1 font-sans text-xs uppercase tracking-wider text-foreground hover:bg-gold/10"
            >
              Stoppen
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startCamera()}
              disabled={!barcodeSupported}
              className="rounded-sm border border-bordeaux-light/40 bg-gold/10 px-3 py-1 font-sans text-xs uppercase tracking-wider text-bordeaux-light hover:bg-gold/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Kamera starten
            </button>
          )}
        </div>

        {!barcodeSupported ? (
          <p className="font-sans text-xs text-foreground/50">
            Dein Browser unterstützt den nativen QR-Scanner nicht. Nutze die
            manuelle Eingabe darunter (Chrome/Edge auf Android oder aktuelles
            Safari empfohlen).
          </p>
        ) : null}

        {cameraError ? (
          <div className="mt-2 rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-2 font-sans text-xs text-bordeaux-light">
            {cameraError}
          </div>
        ) : null}

        <div className="mt-3 aspect-video w-full overflow-hidden rounded-sm border border-bordeaux-light/10 bg-black">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            muted
            playsInline
          />
        </div>
      </div>

      {/* Manuelle Eingabe */}
      <form
        onSubmit={handleManualSubmit}
        className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4"
      >
        <label
          htmlFor="manualToken"
          className="mb-2 block font-sans text-xs uppercase tracking-wider text-foreground/60"
        >
          Manuelle Eingabe
        </label>
        <div className="flex gap-2">
          <input
            id="manualToken"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="MZNT-..."
            className="flex-1 rounded-sm border border-bordeaux-light/20 bg-[#141414] px-3 py-2 font-mono text-sm text-foreground focus:border-bordeaux-light/50 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-sm border border-bordeaux-light/40 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light hover:bg-gold/20"
          >
            Prüfen
          </button>
        </div>
      </form>

      {/* Fehler */}
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-bordeaux-light/50 bg-bordeaux/20 p-5 font-sans text-sm text-bordeaux-light"
        >
          <div className="font-display text-lg text-bordeaux-light">
            ✗ Ungültig
          </div>
          <div className="mt-1">{error}</div>
          <button
            type="button"
            onClick={handleReset}
            className="mt-3 rounded-sm border border-bordeaux-light/40 px-3 py-1 text-xs uppercase tracking-wider hover:bg-bordeaux/30"
          >
            Nächstes Ticket
          </button>
        </div>
      ) : null}

      {/* Ergebnis */}
      {ticket ? (
        <div
          className={`rounded-2xl border p-5 font-sans text-sm ${
            isEntwertet
              ? 'border-foreground/30 bg-foreground/5 text-foreground/60'
              : isStorniert
                ? 'border-bordeaux-light/50 bg-bordeaux/20 text-bordeaux-light'
                : hasWarnings || !buchungOk
                  ? 'border-bordeaux-light/50 bg-gold/10 text-bordeaux-light'
                  : 'border-green-600/50 bg-green-900/20 text-green-300'
          }`}
        >
          <div className="font-display text-2xl">
            {isEntwertet
              ? '↺ Bereits entwertet'
              : isStorniert
                ? '✗ Storniert'
                : hasWarnings || !buchungOk
                  ? '⚠ Prüfen'
                  : '✓ Gültig'}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
            <Row label="Ticket-ID" value={`#${ticket.ticketId ?? '—'}`} />
            <Row label="Buchung" value={ticket.buchungsnummer ?? '—'} />
            <Row
              label="Name"
              value={
                `${ticket.vorname ?? ''} ${ticket.nachname ?? ''}`.trim() || '—'
              }
            />
            <Row label="Menü" value={ticket.menuoption} />
            {result?.event ? (
              <Row
                label="Event"
                value={result.event.name ?? '—'}
                colspan
              />
            ) : null}
            {ticket.allergieNotiz ? (
              <Row
                label="Allergie / Notiz"
                value={ticket.allergieNotiz}
                colspan
              />
            ) : null}
            {isEntwertet && ticket.entwertetAm ? (
              <Row
                label="Entwertet am"
                value={new Date(ticket.entwertetAm).toLocaleString('de-CH', {
                  timeZone: 'Europe/Zurich',
                })}
                colspan
              />
            ) : null}
          </div>

          {hasWarnings ? (
            <ul className="mt-3 list-inside list-disc text-xs">
              {result?.warnings?.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            {isActive && !isEntwertet && !isStorniert ? (
              <button
                type="button"
                onClick={handleEntwerten}
                disabled={pendingEntwerten}
                className="rounded-sm border border-green-500/60 bg-green-900/30 px-4 py-2 font-sans text-xs uppercase tracking-wider text-green-200 hover:bg-green-900/50 disabled:opacity-50"
              >
                {pendingEntwerten ? 'Entwerten …' : 'Einlass bestätigen'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleReset}
              className="rounded-sm border border-foreground/30 px-4 py-2 font-sans text-xs uppercase tracking-wider text-foreground/80 hover:bg-foreground/5"
            >
              Nächstes Ticket
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Row({
  label,
  value,
  colspan = false,
}: {
  label: string
  value: string
  colspan?: boolean
}) {
  return (
    <div className={colspan ? 'sm:col-span-2' : ''}>
      <div className="text-xs uppercase tracking-wider opacity-60">{label}</div>
      <div className="font-mono text-sm">{value}</div>
    </div>
  )
}
