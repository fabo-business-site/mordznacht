import type { Metadata } from 'next'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'

export const metadata: Metadata = {
  title: 'Seite nicht gefunden',
  description:
    'Diese Seite existiert nicht oder wurde verschoben. Zurück zur Startseite von Mord\'Z\'Nacht.',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center">
      <Container size="md" className="py-20 text-center">
        <p className="mb-4 font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light">
          Fehler 404
        </p>
        <Heading as="h1" size="xl" className="items-center">
          Der Vorhang bleibt zu
        </Heading>
        <Divider className="my-8" />
        <p className="mb-10 text-foreground/80">
          Diese Seite existiert nicht oder wurde verschoben. Vielleicht finden
          Sie auf der Startseite, wonach Sie suchen.
        </p>
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button href="/" variant="primary">
            Zur Startseite
          </Button>
          <Button href="/tickets" variant="secondary">
            Tickets ansehen
          </Button>
        </div>
      </Container>
    </main>
  )
}
