/**
 * PDF-Generierung für Buchungsbestätigung + Einzeltickets.
 *
 * Erzeugt EIN PDF mit:
 *   - Titelseite (Logo, Event, Kunde, Gesamtbetrag)
 *   - Ein Ticket pro Seite (Vorname/Nachname, Menüoption, QR-Code)
 *
 * React-PDF rendert server-side zu einem Buffer. Der Buffer geht
 * anschliessend via lib/cloudinary/client.ts in den Cloudinary-Ordner
 * `tickets/` und die URL wird auf allen Tickets und in der Mail
 * hinterlegt.
 *
 * Hinweis: React-PDF braucht KEIN JSX-Transform das DOM-Tags kennt —
 * die <Document>/<Page>/<Text>/<Image>-Komponenten sind alle aus
 * @react-pdf/renderer. Datei muss .tsx sein wegen JSX.
 */

import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  pdf,
} from '@react-pdf/renderer'
import type { TicketMenuOption } from '@/lib/airtable'
import { renderQrDataUrl } from './qr'

export type PdfTicketRow = {
  vorname: string
  nachname: string
  menuoption: TicketMenuOption
  allergieNotiz?: string | null
  qrToken: string
  qrDataUrl: string
}

export type BuildPdfInput = {
  buchungsnummerLabel: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  restaurantName: string | null
  kundeEmail: string
  kundeName: string
  endbetrag: number
  tickets: PdfTicketRow[]
}

const COLORS = {
  bg: '#0b0b0b',
  panel: '#121212',
  gold: '#C9A84C',
  goldDim: '#6f5d2a',
  foreground: '#f5f1e4',
  muted: '#a8a08b',
  bordeaux: '#8B1A1A',
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: COLORS.bg,
    color: COLORS.foreground,
    padding: 48,
    fontSize: 11,
    fontFamily: 'Helvetica',
  },
  eyebrow: {
    fontSize: 9,
    color: COLORS.gold,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  h1: {
    fontSize: 28,
    color: COLORS.foreground,
    marginBottom: 6,
    fontFamily: 'Times-Roman',
  },
  h2: {
    fontSize: 18,
    color: COLORS.foreground,
    marginBottom: 4,
    fontFamily: 'Times-Roman',
  },
  rule: {
    borderBottomWidth: 0.6,
    borderBottomColor: COLORS.goldDim,
    marginVertical: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontSize: 8,
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  value: {
    fontSize: 12,
    color: COLORS.foreground,
    marginTop: 2,
  },
  panel: {
    backgroundColor: COLORS.panel,
    borderWidth: 0.6,
    borderColor: COLORS.goldDim,
    padding: 18,
    marginTop: 12,
  },
  ticketHero: {
    alignItems: 'center',
    marginBottom: 14,
  },
  qrBox: {
    alignItems: 'center',
    marginTop: 18,
  },
  qrImage: {
    width: 220,
    height: 220,
  },
  qrToken: {
    marginTop: 8,
    fontSize: 10,
    color: COLORS.gold,
    letterSpacing: 1.2,
  },
  footer: {
    position: 'absolute',
    left: 48,
    right: 48,
    bottom: 32,
    fontSize: 8,
    color: COLORS.muted,
    textAlign: 'center',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  hinweis: {
    marginTop: 14,
    fontSize: 9,
    color: COLORS.muted,
    lineHeight: 1.5,
  },
})

function Footer() {
  return (
    <Text style={styles.footer} fixed>
      Mord&apos;Z&apos;Nacht · mordznacht.com · tickets@mordznacht.com
    </Text>
  )
}

function CoverPage(props: BuildPdfInput) {
  return (
    <Page size="A4" style={styles.page}>
      <Text style={styles.eyebrow}>Buchungsbestätigung</Text>
      <Text style={styles.h1}>Mord&apos;Z&apos;Nacht</Text>
      <Text style={{ color: COLORS.muted, marginBottom: 18 }}>
        Dinner-Krimi-Theater · Liechtenstein
      </Text>

      <View style={styles.panel}>
        <Text style={styles.label}>Buchungsnummer</Text>
        <Text style={[styles.value, { fontSize: 20, color: COLORS.gold }]}>
          {props.buchungsnummerLabel}
        </Text>

        <View style={styles.rule} />

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Event</Text>
            <Text style={styles.value}>{props.eventName}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>Datum</Text>
            <Text style={styles.value}>
              {props.eventDatum ?? '—'}
              {props.eventUhrzeit ? ` · ${props.eventUhrzeit}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Restaurant</Text>
            <Text style={styles.value}>{props.restaurantName ?? '—'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>Tickets</Text>
            <Text style={styles.value}>{props.tickets.length}</Text>
          </View>
        </View>

        <View style={styles.rule} />

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Kunde</Text>
            <Text style={styles.value}>{props.kundeName}</Text>
            <Text style={{ fontSize: 10, color: COLORS.muted }}>
              {props.kundeEmail}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>Bezahlt</Text>
            <Text style={[styles.value, { color: COLORS.gold }]}>
              CHF {props.endbetrag.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.hinweis}>
        Auf den nachfolgenden Seiten findest du deine Tickets. Bitte bring sie
        entweder ausgedruckt oder auf dem Smartphone mit — wir scannen den
        QR-Code am Einlass. Bei Fragen erreichst du uns jederzeit unter
        tickets@mordznacht.com.
      </Text>

      <Footer />
    </Page>
  )
}

function TicketPage({
  row,
  index,
  total,
  buchungsnummerLabel,
  eventName,
  eventDatum,
  eventUhrzeit,
  restaurantName,
}: {
  row: PdfTicketRow
  index: number
  total: number
  buchungsnummerLabel: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  restaurantName: string | null
}) {
  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.ticketHero}>
        <Text style={styles.eyebrow}>Ticket {index} / {total}</Text>
        <Text style={styles.h2}>{eventName}</Text>
        <Text style={{ color: COLORS.muted, fontSize: 10 }}>
          {eventDatum ?? ''} {eventUhrzeit ? `· ${eventUhrzeit}` : ''}
          {restaurantName ? ` · ${restaurantName}` : ''}
        </Text>
      </View>

      <View style={styles.panel}>
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Gast</Text>
            <Text style={styles.value}>
              {row.vorname} {row.nachname}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>Buchung</Text>
            <Text style={[styles.value, { color: COLORS.gold }]}>
              {buchungsnummerLabel}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Menü</Text>
            <Text style={styles.value}>{row.menuoption}</Text>
          </View>
        </View>

        {row.allergieNotiz ? (
          <View style={{ marginTop: 8 }}>
            <Text style={styles.label}>Allergie-Notiz</Text>
            <Text style={{ fontSize: 10, color: COLORS.foreground, marginTop: 2 }}>
              {row.allergieNotiz}
            </Text>
          </View>
        ) : null}

        <View style={styles.qrBox}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={row.qrDataUrl} style={styles.qrImage} />
          <Text style={styles.qrToken}>{row.qrToken}</Text>
        </View>
      </View>

      <Text style={styles.hinweis}>
        Dieses Ticket ist nur zusammen mit einem gültigen Lichtbildausweis
        gültig. Bitte erscheine 15 Minuten vor Einlass am Veranstaltungsort.
        Der QR-Code wird am Einlass gescannt — jedes Ticket nur einmal.
      </Text>

      <Footer />
    </Page>
  )
}

export async function buildBuchungsPdf(
  input: BuildPdfInput,
): Promise<Buffer> {
  const doc = (
    <Document
      title={`Mord'Z'Nacht Tickets — ${input.buchungsnummerLabel}`}
      author="Mord'Z'Nacht"
      subject={`Tickets für ${input.eventName}`}
    >
      <CoverPage {...input} />
      {input.tickets.map((row, i) => (
        <TicketPage
          key={row.qrToken}
          row={row}
          index={i + 1}
          total={input.tickets.length}
          buchungsnummerLabel={input.buchungsnummerLabel}
          eventName={input.eventName}
          eventDatum={input.eventDatum}
          eventUhrzeit={input.eventUhrzeit}
          restaurantName={input.restaurantName}
        />
      ))}
    </Document>
  )

  const asPdf = pdf(doc)
  const blob = await asPdf.toBlob()
  const arrayBuffer = await blob.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

export { renderQrDataUrl }
