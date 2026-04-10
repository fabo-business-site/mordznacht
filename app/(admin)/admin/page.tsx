import type { Metadata } from 'next'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'

export const metadata: Metadata = {
  title: 'Übersicht',
  description: 'Admin-Übersicht — interne Seite.',
  robots: { index: false, follow: false },
}

export default function AdminOverviewPage() {
  return (
    <Container size="xl" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Admin">
        Übersicht
      </Heading>
      <Divider className="my-8" align="left" />
      <p className="max-w-2xl text-foreground/70">
        Willkommen im internen Bereich. Diese Übersichtsseite wird in den
        folgenden Schritten mit Kennzahlen und Schnellzugriffen gefüllt. Die
        Sidebar links zeigt nur die Bereiche deiner zugewiesenen Rollen.
      </p>
    </Container>
  )
}
