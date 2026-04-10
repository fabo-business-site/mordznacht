import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { RestaurantForm } from '@/components/admin/RestaurantForm'
import { hasRole, ROLES } from '@/lib/auth/roles'

export const metadata: Metadata = {
  title: 'Neues Restaurant — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminRestaurantNeuPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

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
          Neues Restaurant
        </Heading>
      </div>
      <Divider className="my-8" align="left" />
      <RestaurantForm mode="create" />
    </Container>
  )
}
