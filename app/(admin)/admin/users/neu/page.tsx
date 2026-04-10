import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { NewUserForm } from '@/components/admin/NewUserForm'

export const metadata: Metadata = {
  title: 'Neuer User — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminNewUserPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
    redirect('/admin')
  }

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Admin">
        Neuer User
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Lege einen User manuell an — das ist gedacht für Schauspieler- oder
        Admin-Accounts. Kunden registrieren sich selbst über{' '}
        <code>/registrieren</code>.
      </p>

      <NewUserForm />
    </Container>
  )
}
