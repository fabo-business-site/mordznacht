import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'

/**
 * Layout für alle öffentlichen Seiten (Startseite, Stücke, Tickets, News etc.).
 * Rahmt Seiten mit Header und Footer ein, Hauptinhalt wächst auf volle Höhe.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
      <WhatsAppButton />
    </div>
  )
}
