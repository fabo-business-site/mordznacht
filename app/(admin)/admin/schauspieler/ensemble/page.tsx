import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { Button } from '@/components/ui/Button'
import { hasRole, ROLES } from '@/lib/auth/roles'
import {
  getAlleSchauspieler,
  type Schauspieler,
} from '@/lib/airtable/schauspieler'

export const metadata: Metadata = {
  title: 'Ensemble — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminEnsemblePage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  let people: Schauspieler[] = []
  let loadError: string | null = null
  try {
    people = await getAlleSchauspieler()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Ensemble konnte nicht geladen werden.'
  }

  const aktiv = people.filter((p) => p.aktiv)
  const inaktiv = people.filter((p) => !p.aktiv)

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
          Ensemble
        </Heading>
        <Button href="/admin/schauspieler/ensemble/neu" variant="primary">
          Neue Person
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
      ) : people.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine Einträge. Lege die erste Person an.
        </p>
      ) : (
        <>
          <PersonGrid titel="Aktiv" people={aktiv} />
          {inaktiv.length > 0 ? (
            <div className="mt-12">
              <PersonGrid titel="Inaktiv" people={inaktiv} dimmed />
            </div>
          ) : null}
        </>
      )}
    </Container>
  )
}

function PersonGrid({
  titel,
  people,
  dimmed,
}: {
  titel: string
  people: Schauspieler[]
  dimmed?: boolean
}) {
  return (
    <section>
      <h2 className="mb-4 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light">
        {titel} ({people.length})
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {people.map((p) => (
          <Link
            key={p.id}
            href={`/admin/schauspieler/ensemble/${p.id}`}
            className={`block rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-5 transition-colors hover:border-bordeaux-light/40 ${
              dimmed ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-full border border-bordeaux-light/20 bg-[#1a1a1a]">
                {p.profilbildUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.profilbildUrl}
                    alt={`${p.vorname} ${p.nachname}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-serif text-lg text-foreground/40">
                    {(p.vorname[0] ?? '?') + (p.nachname[0] ?? '')}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-serif text-lg text-foreground">
                  {p.vorname} {p.nachname}
                </div>
                {p.telefon ? (
                  <div className="truncate font-sans text-xs text-foreground/50">
                    {p.telefon}
                  </div>
                ) : null}
              </div>
            </div>
            {p.rollenBeschreibung ? (
              <p className="mt-3 line-clamp-2 font-sans text-sm text-foreground/70">
                {p.rollenBeschreibung}
              </p>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  )
}
