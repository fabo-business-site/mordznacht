import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsListStuecke } from '@/lib/airtable/cms'

export const metadata: Metadata = {
  title: 'Stücke — CMS',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const CMS_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT]

export default async function AdminCmsStueckeListPage() {
  const session = await auth()
  if (!hasRole(session, CMS_ROLES)) redirect('/admin')

  const stuecke = await cmsListStuecke().catch(() => [])

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <div className="flex items-start justify-between gap-4">
        <Heading as="h1" size="lg" eyebrow="CMS">
          Stücke
        </Heading>
        <Link
          href="/admin/cms/stuecke/neu"
          className="shrink-0 rounded-sm border border-bordeaux-light/50 bg-gold/10 px-4 py-2 font-sans text-xs uppercase tracking-wider text-bordeaux-light transition hover:bg-gold/20"
        >
          + Neues Stück
        </Link>
      </div>
      <Divider className="my-8" align="left" />

      {stuecke.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine Stücke angelegt.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-bordeaux-light/10">
              <tr className="font-sans text-xs uppercase tracking-wider text-foreground/50">
                <th className="px-4 py-3">Titel</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Bearbeiten</th>
              </tr>
            </thead>
            <tbody>
              {stuecke.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-bordeaux-light/5 last:border-b-0 hover:bg-[#141414]"
                >
                  <td className="px-4 py-3 font-sans text-foreground">
                    {s.titel || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-foreground/70">
                    {s.slug || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-sans text-xs uppercase tracking-wider ${
                        s.status === 'Aktiv'
                          ? 'border-green-600/40 bg-green-900/20 text-green-300'
                          : 'border-foreground/20 bg-foreground/5 text-foreground/50'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/cms/stuecke/${s.id}`}
                      className="font-sans text-xs uppercase tracking-wider text-bordeaux-light hover:underline"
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
