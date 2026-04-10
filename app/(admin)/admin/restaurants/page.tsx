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
  getAlleRestaurantsAdmin,
  type Restaurant,
} from '@/lib/airtable/restaurants'

export const metadata: Metadata = {
  title: 'Restaurants — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminRestaurantsPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  let restaurants: Restaurant[] = []
  let loadError: string | null = null
  try {
    restaurants = await getAlleRestaurantsAdmin()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Restaurants konnten nicht geladen werden.'
  }

  return (
    <Container size="xl" className="py-10 sm:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading as="h1" size="lg" eyebrow="Eventmanager">
          Partner-Restaurants
        </Heading>
        <Button href="/admin/restaurants/neu" variant="primary">
          Neues Restaurant
        </Button>
      </div>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/60">
        Restaurants erscheinen auf der Homepage erst, sobald mindestens ein
        aktiver oder ausverkaufter Event in der Zukunft mit dem Restaurant
        verknüpft ist.
      </p>

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : restaurants.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Noch keine Restaurants vorhanden.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c]">
          <table className="w-full min-w-[720px] text-left font-sans text-sm">
            <thead className="border-b border-bordeaux-light/15 text-xs uppercase tracking-wider text-foreground/60">
              <tr>
                <th className="px-4 py-3">Logo</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Ort</th>
                <th className="px-4 py-3 text-right">Events</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {restaurants.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-bordeaux-light/10 last:border-0"
                >
                  <td className="px-4 py-3">
                    {r.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.logoUrl}
                        alt={r.name}
                        className="h-10 w-10 rounded-sm border border-bordeaux-light/20 bg-black object-contain"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-bordeaux-light/15 font-sans text-xs text-foreground/40">
                        —
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-foreground">{r.name}</td>
                  <td className="px-4 py-3 text-foreground/70">
                    {r.ort ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-foreground/70">
                    {r.eventIds.length}
                  </td>
                  <td className="px-4 py-3">
                    {r.aktiv ? (
                      <span className="inline-block rounded-sm border border-green-600/40 bg-green-900/20 px-2 py-0.5 font-sans text-xs uppercase tracking-wider text-green-300">
                        Aktiv
                      </span>
                    ) : (
                      <span className="inline-block rounded-sm border border-foreground/20 bg-foreground/5 px-2 py-0.5 font-sans text-xs uppercase tracking-wider text-foreground/50">
                        Inaktiv
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/restaurants/${r.id}`}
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
