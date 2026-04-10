import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { StueckForm } from '@/components/admin/StueckForm'

export const metadata: Metadata = {
  title: 'Neues Stück — CMS',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminCmsStueckNeuPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="CMS">
        Neues Stück
      </Heading>
      <Divider className="my-8" align="left" />
      <StueckForm mode="create" initial={{}} />
    </Container>
  )
}
