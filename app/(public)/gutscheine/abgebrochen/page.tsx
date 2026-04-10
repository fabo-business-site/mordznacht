import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Gutschein-Kauf abgebrochen — Mord'Z'Nacht",
  robots: { index: false, follow: false },
}

export default function GutscheinAbgebrochenPage() {
  return (
    <>
      <PageHero
        eyebrow="Zahlung abgebrochen"
        titel="Kein Problem"
        lead="Du hast den Gutschein-Kauf abgebrochen. Es wurde nichts belastet — du kannst den Vorgang jederzeit erneut starten."
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center">
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button href="/gutscheine/kaufen" variant="primary">
                Erneut versuchen
              </Button>
              <Link
                href="/gutscheine"
                className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
              >
                Zurück
              </Link>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
