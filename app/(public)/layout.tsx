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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-bordeaux focus:px-4 focus:py-2 focus:text-foreground"
      >
        Zum Inhalt springen
      </a>
      <Header />
      <main id="main-content" className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
    </div>
  )
}
