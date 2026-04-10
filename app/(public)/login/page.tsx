import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { Heading } from '@/components/ui/Heading'
import { Section } from '@/components/ui/Section'
import { LoginForm } from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: 'Anmelden',
  description:
    "Anmelden bei Mord'Z'Nacht — Zugang zum Kundenbereich, Schauspieler-Portal und Admin-Bereich.",
  alternates: { canonical: '/login' },
  robots: { index: true, follow: true },
}

export default function LoginPage() {
  // OAuth-/Magic-Link-Provider werden nur angeboten wenn die nötigen
  // Credentials im Environment vorhanden sind (vgl. auth.config.ts).
  const providers = {
    google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    facebook: !!(
      process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET
    ),
    resend: !!process.env.RESEND_API_KEY,
  }

  return (
    <Section spacing="md">
      <Container size="sm">
        <div className="text-center">
          <Heading as="h1" size="lg" eyebrow="Anmelden" className="items-center">
            Willkommen zurück
          </Heading>
          <Divider className="my-8" />
        </div>
        <Suspense
          fallback={
            <div className="py-8 text-center text-foreground/50">
              Formular wird geladen…
            </div>
          }
        >
          <LoginForm providers={providers} />
        </Suspense>
      </Container>
    </Section>
  )
}
