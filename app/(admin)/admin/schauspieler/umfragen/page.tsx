import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { Button } from '@/components/ui/Button'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleUmfragen, type Umfrage } from '@/lib/airtable/umfragen'

export const metadata: Metadata = {
  title: 'Umfragen — Admin',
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

export default async function AdminUmfragenPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  let umfragen: Umfrage[] = []
  let loadError: string | null = null
  try {
    umfragen = await getAlleUmfragen()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Umfragen konnten nicht geladen werden.'
  }

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
          Verfügbarkeits-Umfragen
        </Heading>
        <Button href="/admin/schauspieler/umfragen/neu" variant="primary">
          Neue Umfrage
        </Button>
      </div>
      <Divider className="my-8" align="left" />

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : umfragen.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine Umfragen erstellt.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {umfragen.map((u) => (
            <Link
              key={u.id}
              href={`/admin/schauspieler/umfragen/${u.id}`}
              className="block rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5 transition-colors hover:border-bordeaux-light/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-serif text-lg text-foreground">
                    {u.titel || '(ohne Titel)'}
                  </div>
                  <div className="mt-1 font-sans text-xs text-foreground/50">
                    Erstellt: {fmtDatum(u.erstelltAm)}
                    {u.deadline ? ` · Deadline: ${fmtDatum(u.deadline)}` : ''}
                  </div>
                </div>
                <span
                  className={`inline-block rounded-sm border px-2 py-0.5 font-sans text-xs uppercase tracking-wider ${
                    u.status === 'offen'
                      ? 'border-green-600/40 bg-green-900/20 text-green-300'
                      : 'border-foreground/20 bg-foreground/5 text-foreground/50'
                  }`}
                >
                  {u.status}
                </span>
              </div>
              <div className="mt-3 font-sans text-sm text-foreground/70">
                {u.daten.length} Datums-Vorschlag
                {u.daten.length === 1 ? '' : 'e'} · {u.antwortIds.length}{' '}
                Antwort{u.antwortIds.length === 1 ? '' : 'en'}
              </div>
            </Link>
          ))}
        </div>
      )}
    </Container>
  )
}
