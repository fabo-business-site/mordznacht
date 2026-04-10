import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { RestaurantForm } from '@/components/admin/RestaurantForm'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getRestaurantById } from '@/lib/airtable/restaurants'

export const metadata: Metadata = {
  title: 'Restaurant bearbeiten — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminRestaurantEditPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  const restaurant = await getRestaurantById(params.id)
  if (!restaurant) notFound()

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href="/admin/restaurants"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zur Übersicht
      </Link>
      <div className="mt-4">
        <Heading as="h1" size="lg" eyebrow="Eventmanager">
          {restaurant.name || 'Restaurant bearbeiten'}
        </Heading>
        {restaurant.eventIds.length > 0 ? (
          <p className="mt-2 font-sans text-sm text-foreground/60">
            {restaurant.eventIds.length} verknüpfte(r) Event(s) — kann nicht
            gelöscht, aber auf inaktiv gesetzt werden.
          </p>
        ) : null}
      </div>
      <Divider className="my-8" align="left" />
      <RestaurantForm
        mode="edit"
        restaurantId={restaurant.id}
        initial={{
          name: restaurant.name,
          logoUrl: restaurant.logoUrl,
          adresse: restaurant.adresse ?? '',
          plz: restaurant.plz ?? '',
          ort: restaurant.ort ?? '',
          website: restaurant.website ?? '',
          telefon: restaurant.telefon ?? '',
          beschreibung: restaurant.beschreibung ?? '',
          fotos: restaurant.fotos,
          aktiv: restaurant.aktiv,
        }}
      />
    </Container>
  )
}
