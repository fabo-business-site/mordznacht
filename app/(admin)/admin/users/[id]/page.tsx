import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getUserById } from '@/lib/airtable/users'
import {
  getAlleSchauspieler,
  type Schauspieler,
} from '@/lib/airtable/schauspieler'
import { UserForm } from '@/components/admin/UserForm'

export const metadata: Metadata = {
  title: 'User bearbeiten — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminUserDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
    redirect('/admin')
  }

  const user = await getUserById(params.id)
  if (!user) notFound()

  const ensemble: Schauspieler[] = await getAlleSchauspieler().catch(() => [])
  const linkedSchauspieler = ensemble.find((s) => s.userIds.includes(user.id))

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Admin">
        User bearbeiten
      </Heading>
      <Divider className="my-8" align="left" />

      <UserForm
        userId={user.id}
        initial={{
          email: user.email,
          name: user.name ?? '',
          rollen: user.rollen,
          aktiv: user.aktiv,
          linkedSchauspielerId: linkedSchauspieler?.id ?? null,
        }}
        ensemble={ensemble.map((s) => ({
          id: s.id,
          name: `${s.vorname} ${s.nachname}`.trim() || '—',
          aktiv: s.aktiv,
          hasOtherUser: s.userIds.length > 0 && !s.userIds.includes(user.id),
        }))}
      />
    </Container>
  )
}
