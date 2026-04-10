import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { NoLinkNotice } from '@/components/schauspieler/NoLinkNotice'
import { getMeinSchauspieler } from '@/lib/schauspieler/me'
import { getAktiveSchauspieler } from '@/lib/airtable/schauspieler'

export const metadata: Metadata = {
  title: 'Team — Bühne',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function initials(vorname: string, nachname: string): string {
  return `${vorname.charAt(0)}${nachname.charAt(0)}`.toUpperCase() || '?'
}

export default async function TeamPage() {
  const me = await getMeinSchauspieler()
  if (me.kind === 'no-session') redirect('/login?callbackUrl=/schauspieler/team')
  if (me.kind === 'forbidden') redirect('/')
  if (me.kind === 'no-link') return <NoLinkNotice />

  const ensemble = await getAktiveSchauspieler().catch(() => [])

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Team
      </Heading>
      <Divider className="my-8" align="left" />

      <p className="mb-6 max-w-2xl font-sans text-sm text-foreground/70">
        Das aktuelle Ensemble. Telefonnummern findest du auf der Detail-Karte —
        bleibt aber bitte diskret mit den Daten deiner Mitspielenden.
      </p>

      {ensemble.length === 0 ? (
        <p className="font-sans text-sm text-foreground/60">
          Das Ensemble ist noch nicht gepflegt.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ensemble.map((p) => (
            <div
              key={p.id}
              className="flex gap-4 rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-4"
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-bordeaux-light/20 bg-[#141414]">
                {p.profilbildUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.profilbildUrl}
                    alt={`${p.vorname} ${p.nachname}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-lg text-bordeaux-light/70">
                    {initials(p.vorname, p.nachname)}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-lg text-foreground">
                  {p.vorname} {p.nachname}
                </div>
                {p.rollenBeschreibung ? (
                  <div className="mt-1 font-sans text-xs text-foreground/60">
                    {p.rollenBeschreibung}
                  </div>
                ) : null}
                {p.telefon ? (
                  <a
                    href={`tel:${p.telefon}`}
                    className="mt-2 block font-mono text-xs text-bordeaux-light hover:underline"
                  >
                    {p.telefon}
                  </a>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </Container>
  )
}
