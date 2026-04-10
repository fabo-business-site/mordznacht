import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { CloseUmfrageButton } from '@/components/admin/CloseUmfrageButton'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getUmfrageById,
  getAntwortenFuerUmfrage,
} from '@/lib/airtable/umfragen'
import { getAlleSchauspieler } from '@/lib/airtable/schauspieler'

export const metadata: Metadata = {
  title: 'Umfrage — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function fmtDatum(d: Date | null): string {
  if (!d) return '—'
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export default async function UmfrageDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  const umfrage = await getUmfrageById(params.id)
  if (!umfrage) notFound()

  const [antworten, schauspieler] = await Promise.all([
    getAntwortenFuerUmfrage(params.id),
    getAlleSchauspieler(),
  ])

  // Build matrix: schauspielerId -> datum -> verfuegbar
  const matrix = new Map<string, Map<string, boolean>>()
  for (const a of antworten) {
    if (!a.schauspielerId || !a.datum) continue
    const key = a.datum.toISOString().slice(0, 10)
    if (!matrix.has(a.schauspielerId))
      matrix.set(a.schauspielerId, new Map())
    matrix.get(a.schauspielerId)!.set(key, a.verfuegbar)
  }

  const beteiligteIds = new Set(
    antworten.map((a) => a.schauspielerId).filter((x): x is string => !!x),
  )
  const beteiligte = schauspieler.filter((s) => beteiligteIds.has(s.id))

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Link
        href="/admin/schauspieler/umfragen"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zu den Umfragen
      </Link>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
            {umfrage.titel || '(ohne Titel)'}
          </Heading>
          <div className="mt-2 font-sans text-sm text-foreground/60">
            Erstellt {fmtDatum(umfrage.erstelltAm)}
            {umfrage.deadline
              ? ` · Deadline ${fmtDatum(umfrage.deadline)}`
              : ''}
          </div>
        </div>
        <span
          className={`inline-block rounded-sm border px-3 py-1 font-sans text-xs uppercase tracking-wider ${
            umfrage.status === 'offen'
              ? 'border-green-600/40 bg-green-900/20 text-green-300'
              : 'border-foreground/20 bg-foreground/5 text-foreground/50'
          }`}
        >
          {umfrage.status}
        </span>
      </div>
      <Divider className="my-8" align="left" />

      {umfrage.daten.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Keine Datums-Vorschläge.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
          <table className="w-full min-w-[600px] text-left font-sans text-sm">
            <thead className="border-b border-bordeaux-light/15 text-xs uppercase tracking-wider text-foreground/60">
              <tr>
                <th className="px-4 py-3">Person</th>
                {umfrage.daten.map((d) => (
                  <th key={d} className="px-3 py-3 text-center">
                    {d.slice(5)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {beteiligte.length === 0 ? (
                <tr>
                  <td
                    colSpan={umfrage.daten.length + 1}
                    className="px-4 py-6 text-center text-foreground/50"
                  >
                    Noch keine Antworten.
                  </td>
                </tr>
              ) : (
                beteiligte.map((p) => {
                  const row = matrix.get(p.id)
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-bordeaux-light/10 last:border-0"
                    >
                      <td className="px-4 py-3 text-foreground">
                        {p.vorname} {p.nachname}
                      </td>
                      {umfrage.daten.map((d) => {
                        const verfuegbar = row?.get(d)
                        return (
                          <td
                            key={d}
                            className="px-3 py-3 text-center text-lg"
                            aria-label={
                              verfuegbar === undefined
                                ? 'keine Antwort'
                                : verfuegbar
                                  ? 'verfügbar'
                                  : 'nicht verfügbar'
                            }
                          >
                            {verfuegbar === undefined ? (
                              <span className="text-foreground/30">·</span>
                            ) : verfuegbar ? (
                              <span className="text-green-400">✓</span>
                            ) : (
                              <span className="text-bordeaux-light">✗</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {umfrage.status === 'offen' ? (
        <div className="mt-8">
          <CloseUmfrageButton umfrageId={umfrage.id} />
        </div>
      ) : null}
    </Container>
  )
}
