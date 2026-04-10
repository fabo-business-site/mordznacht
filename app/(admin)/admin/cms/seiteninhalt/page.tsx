import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { cmsListSeiteninhalt } from '@/lib/airtable/cms'
import { SeiteninhaltManager } from '@/components/admin/SeiteninhaltManager'

export const metadata: Metadata = {
  title: 'Seiteninhalt — CMS',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminCmsSeiteninhaltPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_EVENT])) {
    redirect('/admin')
  }

  const entries = await cmsListSeiteninhalt().catch(() => [])

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="CMS">
        Seiteninhalt
      </Heading>
      <Divider className="my-8" align="left" />
      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Key-Value-Texte, die an verschiedenen Stellen der Public-Website
        eingebettet sind (z.B. Hero-Claim, Intro-Texte, CTA-Kopien). Keys
        werden vom Entwickler vergeben — ändere nur die Values, ausser du
        weisst was du tust.
      </p>
      <SeiteninhaltManager initial={entries} />
    </Container>
  )
}
