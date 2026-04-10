import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { NoLinkNotice } from '@/components/schauspieler/NoLinkNotice'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import { ProfilForm } from '@/components/schauspieler/ProfilForm'

export const metadata: Metadata = {
  title: 'Profil — Bühne',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function ProfilPage() {
  const me = await getMeinSchauspieler()
  if (me.kind === 'no-session') redirect('/login?callbackUrl=/schauspieler/profil')
  if (me.kind === 'forbidden') redirect('/')
  if (me.kind === 'no-link') return <NoLinkNotice />

  const { schauspieler } = me

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Mein Profil
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Pflege hier dein Bühnen-Profil. Name wird vom Schauspieler-Manager
        verwaltet — alles andere kannst du selbst aktualisieren. Die Bio
        erscheint später auch auf der öffentlichen Team-Seite.
      </p>

      <ProfilForm
        initial={{
          vorname: schauspieler.vorname,
          nachname: schauspieler.nachname,
          profilbildUrl: schauspieler.profilbildUrl,
          bio: schauspieler.bio,
          rollenBeschreibung: schauspieler.rollenBeschreibung,
          telefon: schauspieler.telefon,
        }}
      />
    </Container>
  )
}
