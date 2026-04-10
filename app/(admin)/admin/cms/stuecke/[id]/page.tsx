import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsGetStueck } from '@/lib/airtable/cms'
import { StueckForm } from '@/components/admin/StueckForm'

export const metadata: Metadata = {
  title: 'Stück bearbeiten — CMS',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminCmsStueckDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  const stueck = await cmsGetStueck(params.id)
  if (!stueck) notFound()

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="CMS">
        {stueck.titel || 'Stück bearbeiten'}
      </Heading>
      <Divider className="my-8" align="left" />
      <StueckForm mode="edit" initial={stueck} />
    </Container>
  )
}
