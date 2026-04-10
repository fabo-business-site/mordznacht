import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { ProbeForm } from '@/components/admin/ProbeForm'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { getProbeById } from '@/lib/airtable/proben'
import { getAlleStuecke } from '@/lib/airtable/content'

export const metadata: Metadata = {
  title: 'Probe bearbeiten — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function toDateInput(d: Date | null): string {
  if (!d) return ''
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default async function EditProbePage({
  params,
}: {
  params: { id: string }
}) {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_SCHAUSPIELER])) {
    redirect('/admin')
  }

  const probe = await getProbeById(params.id)
  if (!probe) notFound()

  const stuecke = (await getAlleStuecke()).map((s) => ({
    id: s.id,
    titel: s.titel,
  }))

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Link
        href="/admin/schauspieler/proben"
        className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:underline"
      >
        ← Zurück zu den Proben
      </Link>
      <div className="mt-4">
        <Heading as="h1" size="lg" eyebrow="Schauspieler-Manager">
          {probe.titel || 'Probe bearbeiten'}
        </Heading>
      </div>
      <Divider className="my-8" align="left" />
      <ProbeForm
        mode="edit"
        probeId={probe.id}
        stuecke={stuecke}
        initial={{
          titel: probe.titel,
          datum: toDateInput(probe.datum),
          uhrzeit: probe.uhrzeit ?? '',
          ort: probe.ort ?? '',
          notizen: probe.notizen ?? '',
          stueckId: probe.stueckIds[0] ?? '',
        }}
      />
    </Container>
  )
}
