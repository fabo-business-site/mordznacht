import { Container } from '@/components/ui/Container'
import { Heading } from '@/components/ui/Heading'

/**
 * Zeigt eine Info-Kachel, wenn der eingeloggte User zwar die Rolle
 * schauspieler hat, aber (noch) nicht mit einem Ensemble-Record verlinkt
 * ist. Der Admin muss das Linking in der Airtable-Users-Tabelle nachholen.
 */
export function NoLinkNotice() {
  return (
    <Container size="lg" className="py-10 sm:py-14">
      <Heading as="h1" size="lg" eyebrow="Bühne">
        Willkommen
      </Heading>
      <div className="mt-6 rounded-2xl border border-bordeaux-light/20 bg-[#0c0c0c] p-6 font-sans text-sm text-foreground/80">
        <p>
          Dein Konto ist noch nicht mit einem Ensemble-Eintrag verknüpft. Der
          Schauspieler-Manager muss dich zuerst im Ensemble hinterlegen —
          danach kannst du hier deine Verfügbarkeit, Proben und Events
          verwalten.
        </p>
        <p className="mt-3 text-foreground/60">
          Wende dich bitte an den Schauspieler-Manager.
        </p>
      </div>
    </Container>
  )
}
