import type { ReactNode } from 'react'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'

type PageHeroProps = {
  eyebrow?: string
  titel: string
  lead?: string
  children?: ReactNode
}

/**
 * Einheitlicher Page-Header für alle Public-Unterseiten.
 * Dunkler Bordeaux-Gradient als subtilen Hintergrund, zentrierter Serif-Titel,
 * gold eyebrow, optional Lead-Text und beliebige Children darunter (z.B. CTA).
 */
export function PageHero({ eyebrow, titel, lead, children }: PageHeroProps) {
  return (
    <header className="relative overflow-hidden border-b border-bordeaux-light/10 bg-[#0c0c0c]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(139,26,26,0.25), transparent 60%), radial-gradient(circle at 80% 80%, rgba(201,168,76,0.15), transparent 55%)',
        }}
      />
      <Container size="lg" className="relative py-16 sm:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
          <Heading as="h1" size="xl" eyebrow={eyebrow} className="items-center">
            {titel}
          </Heading>
          {lead ? (
            <p className="font-sans text-base leading-relaxed text-foreground/75 sm:text-lg">
              {lead}
            </p>
          ) : null}
          {children}
        </div>
      </Container>
    </header>
  )
}
