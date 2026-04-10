import type { Metadata } from 'next'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { RegisterForm } from '@/components/auth/RegisterForm'

export const metadata: Metadata = {
  title: 'Konto erstellen',
  description:
    "Registrieren Sie sich für ein Mord'Z'Nacht Konto — Buchungen verwalten, Tickets speichern und Gutscheine einlösen.",
  alternates: { canonical: '/registrieren' },
}

export default function RegisterPage() {
  return (
    <Section spacing="md">
      <Container size="sm">
        <div className="text-center">
          <Heading as="h1" size="lg" eyebrow="Neu bei uns" className="items-center">
            Konto erstellen
          </Heading>
          <Divider className="my-8" />
          <p className="mb-8 text-foreground/70">
            Ein Konto ist optional — Sie können auch als Gast buchen. Mit
            einem Konto sehen Sie Ihre Tickets, können Buchungen stornieren
            und Gutscheine verwalten.
          </p>
        </div>
        <RegisterForm />
      </Container>
    </Section>
  )
}
