/**
 * PDF-Generierung für Gutscheine.
 *
 * Ein einseitiges A4-PDF im Brand-Stil mit:
 *   - Titel + Eyebrow
 *   - Wert gross, gold
 *   - Gutschein-Code in Monospace
 *   - Empfänger-Name + optionale persönliche Nachricht
 *   - Gültigkeitsdatum
 *
 * Wird nach erfolgreicher Zahlung erzeugt und sowohl der Käufer- als
 * auch (optional) der Empfänger-Mail als Anhang beigelegt.
 */

import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer'

export type GutscheinPdfInput = {
  code: string
  wert: number
  kaeuferName: string
  empfaengerName: string | null
  persoenlicheNachricht: string | null
  ablaufAm: Date | null
}

const COLORS = {
  bg: '#0b0b0b',
  panel: '#121212',
  gold: '#C9A84C',
  goldDim: '#6f5d2a',
  foreground: '#f5f1e4',
  muted: '#a8a08b',
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: COLORS.bg,
    color: COLORS.foreground,
    padding: 56,
    fontSize: 12,
    fontFamily: 'Helvetica',
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
  },
  eyebrow: {
    fontSize: 10,
    color: COLORS.gold,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  brand: {
    fontSize: 30,
    color: COLORS.foreground,
    fontFamily: 'Times-Roman',
  },
  sub: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  wertPanel: {
    backgroundColor: COLORS.panel,
    borderWidth: 0.8,
    borderColor: COLORS.goldDim,
    padding: 36,
    alignItems: 'center',
    marginTop: 10,
  },
  wertLabel: {
    fontSize: 10,
    color: COLORS.muted,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  wertValue: {
    fontSize: 56,
    color: COLORS.gold,
    fontFamily: 'Times-Roman',
  },
  code: {
    marginTop: 18,
    fontSize: 18,
    color: COLORS.foreground,
    letterSpacing: 4,
    fontFamily: 'Courier',
  },
  codeHint: {
    marginTop: 6,
    fontSize: 9,
    color: COLORS.muted,
    letterSpacing: 1,
  },
  empfaenger: {
    marginTop: 30,
    backgroundColor: COLORS.panel,
    borderWidth: 0.6,
    borderColor: COLORS.goldDim,
    padding: 22,
  },
  label: {
    fontSize: 9,
    color: COLORS.muted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 13,
    color: COLORS.foreground,
    marginTop: 3,
  },
  nachricht: {
    marginTop: 14,
    fontSize: 12,
    color: COLORS.foreground,
    lineHeight: 1.5,
    fontFamily: 'Times-Italic',
  },
  footer: {
    position: 'absolute',
    left: 56,
    right: 56,
    bottom: 40,
    fontSize: 9,
    color: COLORS.muted,
    textAlign: 'center',
    letterSpacing: 1,
    lineHeight: 1.6,
  },
})

function formatCurrencyChf(n: number): string {
  return `CHF ${n.toFixed(2)}`
}
function formatDatum(d: Date | null): string {
  if (!d) return 'unbefristet'
  try {
    return new Intl.DateTimeFormat('de-CH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Europe/Zurich',
    }).format(d)
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

function GutscheinDoc(input: GutscheinPdfInput) {
  return (
    <Document
      title={`Mord'Z'Nacht Gutschein — ${input.code}`}
      author="Mord'Z'Nacht"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Gutschein</Text>
          <Text style={styles.brand}>Mord&rsquo;Z&rsquo;Nacht</Text>
          <Text style={styles.sub}>Dinner-Krimi-Theater · Liechtenstein</Text>
        </View>

        <View style={styles.wertPanel}>
          <Text style={styles.wertLabel}>Im Wert von</Text>
          <Text style={styles.wertValue}>{formatCurrencyChf(input.wert)}</Text>
          <Text style={styles.code}>{input.code}</Text>
          <Text style={styles.codeHint}>
            Gültig bis {formatDatum(input.ablaufAm)} · online einlösbar im Checkout
          </Text>
        </View>

        <View style={styles.empfaenger}>
          {input.empfaengerName ? (
            <>
              <Text style={styles.label}>Für</Text>
              <Text style={styles.value}>{input.empfaengerName}</Text>
            </>
          ) : (
            <>
              <Text style={styles.label}>Gutschein-Inhaber</Text>
              <Text style={styles.value}>{input.kaeuferName}</Text>
            </>
          )}
          {input.persoenlicheNachricht ? (
            <Text style={styles.nachricht}>
              &laquo; {input.persoenlicheNachricht} &raquo;
            </Text>
          ) : null}
          <Text
            style={{ marginTop: 14, fontSize: 10, color: COLORS.muted }}
          >
            Von {input.kaeuferName}
          </Text>
        </View>

        <Text style={styles.footer} fixed>
          Einlösbar auf mordznacht.com für jedes Stück und jeden Termin.
          {'\n'}Code beim Checkout eingeben. Restwert wird bei Teileinlösung
          angerechnet (v1: Restwert verfällt bei Einlösung).{'\n'}
          Fragen? tickets@mordznacht.com
        </Text>
      </Page>
    </Document>
  )
}

export async function buildGutscheinPdf(
  input: GutscheinPdfInput,
): Promise<Buffer> {
  const asPdf = pdf(<GutscheinDoc {...input} />)
  const blob = await asPdf.toBlob()
  const arrayBuffer = await blob.arrayBuffer()
  return Buffer.from(arrayBuffer)
}
