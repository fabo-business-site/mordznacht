import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsListFaq } from '@/lib/airtable/cms'
import { FaqManager } from '@/components/admin/FaqManager'

export const metadata: Metadata = {
  title: 'FAQ — CMS',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminCmsFaqPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  const faqs = await cmsListFaq().catch(() => [])

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="CMS">
        FAQ
      </Heading>
      <Divider className="my-8" align="left" />
      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Die Reihenfolge bestimmt, wie die Fragen auf der Public-FAQ-Seite
        dargestellt werden. Kleinere Zahl = weiter oben.
      </p>
      <FaqManager initial={faqs} />
    </Container>
  )
}
