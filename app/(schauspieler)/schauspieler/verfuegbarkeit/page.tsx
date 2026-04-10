import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { NoLinkNotice } from '@/components/schauspieler/NoLinkNotice'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import {
  getOffeneUmfragen,
  getAntwortenFuerSchauspieler,
  type Antwort,
} from '@/lib/airtable/umfragen'
import { VerfuegbarkeitForm } from '@/components/schauspieler/VerfuegbarkeitForm'

export const metadata: Metadata = {
  title: 'Verfügbarkeit — Bühne',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function fmtDatum(raw: string): string {
  const d = new Date(raw + 'T00:00:00Z')
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

function answerKey(a: Antwort): string {
  if (!a.datum) return ''
  return a.datum.toISOString().slice(0, 10)
}

export default async function VerfuegbarkeitPage() {
  const me = await getMeinSchauspieler()
  if (me.kind === 'no-session') redirect('/login?callbackUrl=/schauspieler/verfuegbarkeit')
  if (me.kind === 'forbidden') redirect('/')
  if (me.kind === 'no-link') return <NoLinkNotice />

  const { schauspieler } = me

  const umfragen = await getOffeneUmfragen().catch(() => [])

  // Für jede offene Umfrage die eigenen Antworten laden
  const umfragenWithAnswers = await Promise.all(
    umfragen.map(async (u) => {
      const antworten = await getAntwortenFuerSchauspieler(
        u.id,
        schauspieler.id,
      ).catch(() => [])
      const map: Record<string, boolean> = {}
      for (const a of antworten) {
        const key = answerKey(a)
        if (key) map[key] = a.verfuegbar
      }
      return {
        id: u.id,
        titel: u.titel,
        daten: [...u.daten].sort(),
        datenFormatiert: u.daten.map((d) => ({
          iso: d,
          label: fmtDatum(d),
        })),
        deadline: u.deadline ? fmtDatum(u.deadline.toISOString().slice(0, 10)) : null,
        initialAnswers: map,
      }
    }),
  )

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Verfügbarkeit
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Trage hier pro Datum ein, ob du verfügbar bist. Änderungen werden
        sofort gespeichert — es gibt keinen zusätzlichen „Senden"-Knopf.
      </p>

      {umfragenWithAnswers.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Aktuell sind keine offenen Umfragen vorhanden.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {umfragenWithAnswers.map((u) => (
            <VerfuegbarkeitForm
              key={u.id}
              umfrageId={u.id}
              titel={u.titel}
              daten={u.datenFormatiert}
              deadline={u.deadline}
              initialAnswers={u.initialAnswers}
            />
          ))}
        </div>
      )}
    </Container>
  )
}
