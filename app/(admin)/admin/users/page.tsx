import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { Button } from '@/components/ui/Button'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getAlleUsers, type DbUser } from '@/lib/airtable/users'

export const metadata: Metadata = {
  title: 'Users — Admin',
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

function roleBadge(role: string) {
  const toneMap: Record<string, string> = {
    super_admin: 'border-bordeaux-light/50 bg-gold/10 text-bordeaux-light',
    admin_event: 'border-green-600/40 bg-green-900/20 text-green-300',
    admin_finanzen: 'border-green-600/40 bg-green-900/20 text-green-300',
    admin_schauspieler: 'border-green-600/40 bg-green-900/20 text-green-300',
    schauspieler: 'border-foreground/30 bg-foreground/10 text-foreground/80',
    kunde: 'border-foreground/20 bg-foreground/5 text-foreground/50',
  }
  return (
    <span
      key={role}
      className={`mr-1 inline-block rounded-sm border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${
        toneMap[role] ?? 'border-foreground/20 text-foreground/60'
      }`}
    >
      {role}
    </span>
  )
}

export default async function AdminUsersPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
    redirect('/admin')
  }

  let users: DbUser[] = []
  let loadError: string | null = null
  try {
    users = await getAlleUsers()
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : 'Users konnten nicht geladen werden.'
  }

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading as="h1" size="lg" eyebrow="Admin">
          Users
        </Heading>
        <Button href="/admin/users/neu" variant="primary">
          Neuer User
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
      ) : users.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine User vorhanden.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
          <table className="w-full min-w-[760px] text-left font-sans text-sm">
            <thead className="border-b border-bordeaux-light/15 text-xs uppercase tracking-wider text-foreground/60">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Rollen</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Letzter Login</th>
                <th className="px-4 py-3 text-right">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-bordeaux-light/10 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs text-foreground">
                    {u.email}
                  </td>
                  <td className="px-4 py-3 text-foreground/80">
                    {u.name ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {u.rollen.length === 0 ? (
                      <span className="text-xs text-foreground/40">—</span>
                    ) : (
                      u.rollen.map(roleBadge)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-sm border px-2 py-0.5 text-xs uppercase tracking-wider ${
                        u.aktiv
                          ? 'border-green-600/40 bg-green-900/20 text-green-300'
                          : 'border-foreground/20 bg-foreground/5 text-foreground/50'
                      }`}
                    >
                      {u.aktiv ? 'Aktiv' : 'Inaktiv'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground/60">
                    {fmtDatum(u.letzterLogin)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="text-bordeaux-light hover:underline"
                    >
                      Bearbeiten
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  )
}
