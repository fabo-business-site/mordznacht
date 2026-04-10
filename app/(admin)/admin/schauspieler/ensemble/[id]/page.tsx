import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { SchauspielerForm } from '@/components/admin/SchauspielerForm'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getSchauspielerById } from '@/lib/airtable/schauspieler'

export const metadata: Metadata = {
  title: 'Person bearbeiten — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function EditSchauspielerPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  const person = await getSchauspielerById(params.id)
  if (!person) notFound()

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href="/admin/schauspieler/ensemble"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zum Ensemble
      </Link>
      <div className="mt-4">
        <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
          {person.vorname} {person.nachname}
        </Heading>
      </div>
      <Divider className="my-8" align="left" />
      <SchauspielerForm
        mode="edit"
        schauspielerId={person.id}
        initial={{
          vorname: person.vorname,
          nachname: person.nachname,
          profilbildUrl: person.profilbildUrl ?? '',
          bio: person.bio ?? '',
          rollenBeschreibung: person.rollenBeschreibung ?? '',
          telefon: person.telefon ?? '',
          notizen: person.notizen ?? '',
          aktiv: person.aktiv,
        }}
      />
    </Container>
  )
}
