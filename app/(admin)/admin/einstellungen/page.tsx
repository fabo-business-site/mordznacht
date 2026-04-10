import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getEinstellungen } from '@/lib/airtable/einstellungen'
import { EinstellungenForm } from '@/components/admin/EinstellungenForm'

export const metadata: Metadata = {
  title: 'Einstellungen — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminEinstellungenPage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN])) {
    redirect('/admin')
  }

  let einstellungen: Record<string, string> = {}
  let loadError: string | null = null
  try {
    einstellungen = await getEinstellungen()
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Einstellungen konnten nicht geladen werden.'
  }

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Admin">
        Einstellungen
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Systemweite Konfiguration. Änderungen wirken sich sofort auf den
        Storno-Rechner, Warteliste-Zeiten und Scanner-Verhalten aus.
      </p>

      {loadError ? (
        <div
          role="alert"
          className="rounded-sm border border-bordeaux-light/40 bg-bordeaux/10 p-4 font-sans text-sm text-bordeaux-light"
        >
          {loadError}
        </div>
      ) : (
        <EinstellungenForm initial={einstellungen} />
      )}
    </Container>
  )
}
