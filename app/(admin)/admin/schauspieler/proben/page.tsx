import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { Button } from '@/components/ui/Button'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleProben, type Probe } from '@/lib/airtable/proben'

export const metadata: Metadata = {
  title: 'Proben — Admin',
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

export default async function AdminProbenPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  let proben: Probe[] = []
  let loadError: string | null = null
  try {
    proben = await getAlleProben()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Proben konnten nicht geladen werden.'
  }

  const heuteMs = Date.now() - 24 * 60 * 60 * 1000
  const zukunft = proben.filter((p) => p.datum && p.datum.getTime() >= heuteMs)
  const vergangen = proben
    .filter((p) => !p.datum || p.datum.getTime() < heuteMs)
    .reverse()

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
          Proben
        </Heading>
        <Button href="/admin/schauspieler/proben/neu" variant="primary">
          Neue Probe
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
      ) : proben.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine Proben geplant.
        </p>
      ) : (
        <div className="space-y-10">
          <ProbeBlock titel="Kommende Proben" proben={zukunft} />
          {vergangen.length > 0 ? (
            <ProbeBlock titel="Vergangen" proben={vergangen} dimmed />
          ) : null}
        </div>
      )}
    </Container>
  )
}

function ProbeBlock({
  titel,
  proben,
  dimmed,
}: {
  titel: string
  proben: Probe[]
  dimmed?: boolean
}) {
  if (proben.length === 0) {
    return (
      <section>
        <h2 className="mb-4 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
          {titel}
        </h2>
        <p className="font-sans text-sm text-foreground/50">
          Keine Einträge.
        </p>
      </section>
    )
  }
  return (
    <section>
      <h2 className="mb-4 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
        {titel} ({proben.length})
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {proben.map((p) => (
          <Link
            key={p.id}
            href={`/admin/schauspieler/proben/${p.id}`}
            className={`block rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5 transition-colors hover:border-bordeaux-light/40 ${
              dimmed ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-serif text-lg text-foreground">
                  {p.titel || '(ohne Titel)'}
                </div>
                <div className="mt-1 font-sans text-sm text-foreground/70">
                  {fmtDatum(p.datum)}
                  {p.uhrzeit ? ` · ${p.uhrzeit}` : ''}
                </div>
                {p.ort ? (
                  <div className="font-sans text-xs text-foreground/50">
                    {p.ort}
                  </div>
                ) : null}
              </div>
            </div>
            {p.notizen ? (
              <p className="mt-3 line-clamp-2 font-sans text-sm text-foreground/70">
                {p.notizen}
              </p>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  )
}
