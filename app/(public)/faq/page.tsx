import type { Metadata } from 'next'
import { getAktiveFaq } from '@/lib/airtable'
import { PageHero } from '@/components/layout/PageHero'
import { Section } from '@/components/ui/Section'
import { Container } from '@/components/ui/Container'
import { absoluteUrl, siteConfig } from '@/lib/seo/siteConfig'

export const revalidate = 300

export const metadata: Metadata = {
  title: "Häufige Fragen — Mord'Z'Nacht",
  description:
    "Antworten auf die häufigsten Fragen rund um Tickets, Ablauf, Menüs und Gutscheine bei Mord'Z'Nacht.",
  alternates: { canonical: absoluteUrl('/faq') },
  openGraph: {
    title: "FAQ — Mord'Z'Nacht",
    description:
      "Antworten auf häufige Fragen zum Krimidinner-Theater Mord'Z'Nacht.",
    url: absoluteUrl('/faq'),
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
  },
}

export default async function FaqPage() {
  const faq = await getAktiveFaq()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.frage,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.antwort,
      },
    })),
  }

  return (
    <>
      {faq.length > 0 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}

      <PageHero
        eyebrow="Alles geklärt"
        titel="Häufige Fragen"
        lead="Von der Ticketbuchung bis zum Ablauf des Abends — die häufigsten Fragen und unsere Antworten."
      />

      <Section tone="default" spacing="md">
        <Container size="md">
          {faq.length === 0 ? (
            <p className="text-center font-sans text-foreground/70">
              Die FAQ werden derzeit überarbeitet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {faq.map((item) => (
                <li key={item.id}>
                  <details className="group rounded-2xl border border-bordeaux-light/15 bg-[#0c0c0c] transition-colors open:border-bordeaux-light/40">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-serif text-lg text-foreground transition-colors hover:text-bordeaux-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60">
                      <span>{item.frage}</span>
                      <span
                        aria-hidden="true"
                        className="text-2xl text-bordeaux-light transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <div className="border-t border-bordeaux-light/10 px-5 pb-5 pt-4 font-sans text-sm leading-relaxed text-foreground/80">
                      <p className="whitespace-pre-line">{item.antwort}</p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>
    </>
  )
}
