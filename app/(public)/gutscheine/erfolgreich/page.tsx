import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { Button } from '@/components/ui/Button'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Gutschein-Kauf erfolgreich — Mord'Z'Nacht",
  robots: { index: false, follow: false },
}

export default function GutscheinErfolgreichPage() {
  return (
    <>
      <PageHero
        eyebrow="Vielen Dank"
        titel="Gutschein gekauft"
        lead="Deine Zahlung ist eingegangen — wir stellen den Gutschein gerade aus und senden ihn per Mail."
      />
      <Section tone="dark" spacing="md">
        <Container size="md">
          <div className="rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-8 text-center">
            <p className="font-serif text-xl text-foreground">
              Der Gutschein ist unterwegs
            </p>
            <p className="mt-3 font-sans text-sm text-foreground/70">
              Du erhältst den Gutschein als PDF innerhalb der nächsten Minuten
              per Mail. Falls du eine Empfänger-Adresse angegeben hast, geht
              eine zusätzliche Geschenk-Mail direkt an den Empfänger.
            </p>
            <p className="mt-3 font-sans text-sm text-foreground/70">
              Sollte die Mail nicht ankommen, prüfe bitte deinen Spam-Ordner
              oder schreib uns an tickets@mordznacht.com.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button href="/tickets" variant="primary">
                Zum Spielplan
              </Button>
              <Link
                href="/kontakt"
                className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 px-6 font-sans text-sm uppercase tracking-[0.2em] text-bordeaux-light transition-colors hover:bg-gold/10"
              >
                Kontakt
              </Link>
            </div>
          </div>
        </Container>
      </Section>
    </>
  )
}
