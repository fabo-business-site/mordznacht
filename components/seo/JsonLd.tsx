/**
 * Rendert ein beliebiges Schema.org JSON-LD Objekt als <script>-Tag.
 *
 * Server Component — keine Client-Hydration nötig.
 * Einbau: direkt im JSX einer Seite, idealerweise ganz oben.
 *
 * Beispiel:
 *   <JsonLd data={{ "@context": "https://schema.org", "@type": "Event", ... }} />
 */
type JsonLdProps = {
  data: Record<string, unknown> | Record<string, unknown>[]
  id?: string
}

export function JsonLd({ data, id }: JsonLdProps) {
  return (
    <script
      id={id}
      type="application/ld+json"
      // Sicher, weil wir nur Objekte stringifizieren und selbst kontrollieren
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  )
}
