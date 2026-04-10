import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'
import { Divider } from '@/components/ui/Divider'
import { hasRole, ROLES } from '@/lib/auth/roles'

export const metadata: Metadata = {
  title: 'Berichte — Admin',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * Export-Start-Seite. Die eigentliche CSV-Generierung liegt in
 * /api/admin/finanzen/export — diese Seite ist ein schlichtes Formular,
 * das mit GET-Params direkt die Download-Route aufruft (kein JS nötig).
 */
export default async function AdminBerichtePage() {
  const session = await auth()
  if (!hasRole(session, [ROLES.SUPER_ADMIN, ROLES.ADMIN_FINANZEN])) {
    redirect('/admin')
  }

  const heute = new Date()
  const erstesJahr = new Date(heute.getFullYear(), 0, 1)
    .toISOString()
    .slice(0, 10)
  const jetzt = heute.toISOString().slice(0, 10)

  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Finanzmanager">
        Berichte & Export
      </Heading>
      <Divider className="my-8" align="left" />

      <div className="rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] p-6 sm:p-8">
        <h2 className="font-serif text-xl text-foreground">
          Buchungen als CSV exportieren
        </h2>
        <p className="mt-2 font-sans text-sm text-foreground/70">
          Lade eine Liste aller Buchungen in einem gewählten Zeitraum als CSV
          herunter. Die Datei enthält Buchungsnummer, Datum, Event, Kunde,
          Anzahl Tickets, Endbetrag, Zahlungsmethode und Status — Format
          passend für Excel/Numbers (Semikolon, UTF-8 BOM).
        </p>
        <form
          method="get"
          action="/api/admin/finanzen/export"
          className="mt-6 grid gap-4 sm:grid-cols-3"
        >
          <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
            Von
            <input
              type="date"
              name="von"
              defaultValue={erstesJahr}
              className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
            />
          </label>
          <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
            Bis
            <input
              type="date"
              name="bis"
              defaultValue={jetzt}
              className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
            />
          </label>
          <label className="flex flex-col gap-1 font-sans text-xs uppercase tracking-wider text-foreground/60">
            Status
            <select
              name="status"
              defaultValue="Bezahlt"
              className="min-h-[44px] rounded-sm border border-bordeaux-light/20 bg-[#0c0c0c] px-3 py-2 font-sans text-sm text-foreground"
            >
              <option value="Alle">Alle</option>
              <option value="Bezahlt">Nur Bezahlt</option>
              <option value="Reserviert">Nur Reserviert</option>
              <option value="Storniert">Nur Storniert</option>
            </select>
          </label>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center justify-center rounded-sm border border-bordeaux-light/40 bg-gold/10 px-6 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light hover:bg-gold/20"
            >
              CSV herunterladen
            </button>
          </div>
        </form>
      </div>
    </Container>
  )
}
