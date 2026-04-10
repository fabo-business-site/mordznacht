import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { NoLinkNotice } from '@/components/schauspieler/NoLinkNotice'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import {
  getAlleProben,
  getBestaetigungenFuerSchauspieler,
} from '@/lib/airtable/proben'
import { ProbeBestaetigenButtons } from '@/components/schauspieler/ProbeBestaetigenButtons'

export const metadata: Metadata = {
  title: 'Proben — Bühne',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function fmtDatum(d: Date | null): string {
  if (!d) return '—'
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export default async function SchauspielerProbenPage() {
  const me = await getMeinSchauspieler()
  if (me.kind === 'no-session') redirect('/login?callbackUrl=/schauspieler/proben')
  if (me.kind === 'forbidden') redirect('/')
  if (me.kind === 'no-link') return <NoLinkNotice />

  const { schauspieler } = me

  const [proben, bestaetigungen] = await Promise.all([
    getAlleProben({ zukunftNur: true }).catch(() => []),
    getBestaetigungenFuerSchauspieler(schauspieler.id).catch(() => []),
  ])

  const besMap = new Map<string, 'dabei' | 'verhindert'>()
  for (const b of bestaetigungen) {
    if (b.probeId && b.status) besMap.set(b.probeId, b.status)
  }

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Proben
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Bestätige pro Probe, ob du dabei bist. Die Zusagen sind für den
        Schauspieler-Manager einsehbar.
      </p>

      {proben.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Keine kommenden Proben geplant.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {proben.map((p) => {
            const status = besMap.get(p.id) ?? null
            return (
              <li
                key={p.id}
                className="flex flex-col gap-3 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="font-display text-lg text-foreground">
                    {p.titel || 'Probe'}
                  </div>
                  <div className="mt-1 font-sans text-xs text-foreground/60">
                    {fmtDatum(p.datum)}
                    {p.uhrzeit ? ` · ${p.uhrzeit}` : ''}
                    {p.ort ? ` · ${p.ort}` : ''}
                  </div>
                  {p.notizen ? (
                    <div className="mt-2 max-w-xl whitespace-pre-wrap font-sans text-xs text-foreground/70">
                      {p.notizen}
                    </div>
                  ) : null}
                </div>
                <ProbeBestaetigenButtons
                  probeId={p.id}
                  initialStatus={status}
                />
              </li>
            )
          })}
        </ul>
      )}
    </Container>
  )
}
