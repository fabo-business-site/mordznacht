/**
 * HTML-Templates für alle Transaktionsmails.
 *
 * Inline-Styles — E-Mail-Clients ignorieren fast alles andere. Farben
 * spiegeln das Brand (Bordeaux #8B1A1A + Gold #C9A84C auf dunklem
 * Hintergrund). Für Schwarz/Weiss-Clients bleibt die Typo lesbar.
 *
 * Jedes Template liefert sowohl `html` als auch `text` zurück, damit wir
 * beide Felder an Resend schicken können.
 */

const COLORS = {
  bg: '#0b0b0b',
  panel: '#121212',
  border: '#3a2f14',
  gold: '#C9A84C',
  goldDim: '#8a7834',
  foreground: '#f5f1e4',
  muted: '#a8a08b',
  bordeaux: '#8B1A1A',
}

function chf(n: number): string {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    maximumFractionDigits: 2,
  }).format(n)
}

function layout(title: string, inner: string, preheader: string): string {
  return `<!doctype html>
<html lang="de-CH">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background:${COLORS.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${COLORS.foreground};">
    <span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.bg};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:${COLORS.panel};border:1px solid ${COLORS.border};border-radius:4px;">
            <tr>
              <td style="padding:32px 32px 16px 32px;text-align:center;border-bottom:1px solid ${COLORS.border};">
                <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${COLORS.gold};">Mord&rsquo;Z&rsquo;Nacht</div>
                <div style="font-size:13px;color:${COLORS.muted};margin-top:4px;">Dinner-Krimi-Theater &middot; Liechtenstein</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:${COLORS.foreground};font-size:15px;line-height:1.6;">
                ${inner}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 32px 32px;border-top:1px solid ${COLORS.border};text-align:center;color:${COLORS.muted};font-size:11px;letter-spacing:1px;">
                Mord&rsquo;Z&rsquo;Nacht &middot; <a href="https://mordznacht.com" style="color:${COLORS.gold};text-decoration:none;">mordznacht.com</a> &middot; tickets@mordznacht.com
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function h1(text: string): string {
  return `<h1 style="margin:0 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;color:${COLORS.foreground};">${text}</h1>`
}
function p(text: string): string {
  return `<p style="margin:0 0 14px 0;">${text}</p>`
}
function label(text: string): string {
  return `<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${COLORS.muted};">${text}</div>`
}
function value(text: string, color = COLORS.foreground): string {
  return `<div style="font-size:15px;color:${color};margin-top:2px;">${text}</div>`
}
function dataRow(l: string, v: string, vColor?: string): string {
  return `<tr>
    <td style="padding:6px 0;">${label(l)}${value(v, vColor)}</td>
  </tr>`
}
function cta(href: string, text: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td>
        <a href="${href}" style="display:inline-block;background:${COLORS.gold};color:#0a0a0a;text-decoration:none;font-size:13px;letter-spacing:2px;text-transform:uppercase;padding:14px 28px;border-radius:2px;">${text}</a>
      </td>
    </tr>
  </table>`
}
function panel(inner: string): string {
  return `<div style="border:1px solid ${COLORS.border};background:#0f0f0f;padding:20px;margin:16px 0;">${inner}</div>`
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ---------- Buchungsbestätigung (Stripe, bezahlt) ----------

export type BuchungsbestaetigungData = {
  buchungsnummerLabel: string
  kundeName: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  restaurantName: string | null
  anzahlTickets: number
  endbetrag: number
  pdfUrl?: string | null
}

export function buchungsbestaetigungTemplate(d: BuchungsbestaetigungData): {
  subject: string
  html: string
  text: string
} {
  const subject = `Buchung bestätigt — ${d.eventName} (${d.buchungsnummerLabel})`
  const preheader = `Deine Tickets für ${d.eventName} sind bestätigt. Viel Freude am Krimi-Abend.`

  const datumZeile = [
    d.eventDatum ?? null,
    d.eventUhrzeit ? `um ${d.eventUhrzeit} Uhr` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const pdfRow = d.pdfUrl
    ? p(
        `Die Tickets hängen als PDF an dieser Mail und stehen zusätzlich online bereit: <a href="${d.pdfUrl}" style="color:${COLORS.gold};">PDF öffnen</a>`,
      )
    : p('Die Tickets hängen als PDF an dieser Mail.')

  const inner = `
    ${h1('Buchung bestätigt')}
    ${p(`Hallo ${escapeHtml(d.kundeName)},`)}
    ${p(
      `vielen Dank für deine Buchung. Wir freuen uns darauf, dich und deine Begleitung zu einem unvergesslichen Abend begrüssen zu dürfen.`,
    )}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Buchungsnummer', d.buchungsnummerLabel, COLORS.gold)}
        ${dataRow('Event', escapeHtml(d.eventName))}
        ${datumZeile ? dataRow('Datum', escapeHtml(datumZeile)) : ''}
        ${d.restaurantName ? dataRow('Restaurant', escapeHtml(d.restaurantName)) : ''}
        ${dataRow('Anzahl Tickets', String(d.anzahlTickets))}
        ${dataRow('Bezahlt', chf(d.endbetrag), COLORS.gold)}
      </table>
    `)}

    ${pdfRow}

    ${p('Bitte bring die Tickets ausgedruckt oder auf dem Smartphone mit — wir scannen am Einlass. Erscheine bitte 15 Minuten vor Beginn.')}

    ${cta('https://mordznacht.com/tickets', 'Weitere Termine ansehen')}

    ${p(`<span style="color:${COLORS.muted};font-size:13px;">Fragen? Antworte einfach auf diese Mail oder schreibe an tickets@mordznacht.com.</span>`)}
  `

  const text = [
    `Buchung bestätigt — ${d.buchungsnummerLabel}`,
    ``,
    `Hallo ${d.kundeName},`,
    ``,
    `vielen Dank für deine Buchung für "${d.eventName}".`,
    datumZeile ? `Datum: ${datumZeile}` : '',
    d.restaurantName ? `Restaurant: ${d.restaurantName}` : '',
    `Tickets: ${d.anzahlTickets}`,
    `Bezahlt: ${chf(d.endbetrag)}`,
    ``,
    `Die Tickets findest du im PDF-Anhang dieser Mail.`,
    d.pdfUrl ? `PDF online: ${d.pdfUrl}` : '',
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- LLB-Zahlungsanweisungen ----------

export type LlbInstruktionenData = {
  buchungsnummerLabel: string
  kundeName: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  anzahlTickets: number
  endbetrag: number
  iban: string
  kontoinhaber: string
  zahlungsreferenz: string
}

export function llbInstruktionenTemplate(d: LlbInstruktionenData): {
  subject: string
  html: string
  text: string
} {
  const subject = `Zahlungsanweisung — ${d.eventName} (${d.buchungsnummerLabel})`
  const preheader = `Bitte überweise ${chf(d.endbetrag)} mit der Referenz ${d.zahlungsreferenz}.`

  const datumZeile = [
    d.eventDatum ?? null,
    d.eventUhrzeit ? `um ${d.eventUhrzeit} Uhr` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const inner = `
    ${h1('Reservation erhalten')}
    ${p(`Hallo ${escapeHtml(d.kundeName)},`)}
    ${p(
      `wir haben deine Reservation für <strong>${escapeHtml(d.eventName)}</strong>${datumZeile ? ` am ${escapeHtml(datumZeile)}` : ''} erhalten. Damit die Plätze definitiv für dich reserviert bleiben, bitten wir um Überweisung des Gesamtbetrags innert <strong>5 Werktagen</strong>.`,
    )}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Betrag', chf(d.endbetrag), COLORS.gold)}
        ${dataRow('Empfänger', escapeHtml(d.kontoinhaber))}
        ${dataRow('IBAN', escapeHtml(d.iban))}
        ${dataRow('Zahlungsreferenz', escapeHtml(d.zahlungsreferenz), COLORS.gold)}
      </table>
    `)}

    ${p(`<strong style="color:${COLORS.gold};">Wichtig:</strong> Bitte gib die Zahlungsreferenz <strong>${escapeHtml(d.zahlungsreferenz)}</strong> unbedingt im Verwendungszweck an — sonst können wir die Zahlung nicht automatisch zuordnen.`)}

    ${p('Sobald der Betrag auf unserem Konto eingegangen ist, erhältst du eine Bestätigungsmail mit den Tickets als PDF.')}

    ${p(`<span style="color:${COLORS.muted};font-size:13px;">Bei Fragen zur Zahlung antworte einfach auf diese Mail oder schreibe an tickets@mordznacht.com.</span>`)}
  `

  const text = [
    `Reservation erhalten — ${d.buchungsnummerLabel}`,
    ``,
    `Hallo ${d.kundeName},`,
    ``,
    `wir haben deine Reservation für "${d.eventName}"${datumZeile ? ` am ${datumZeile}` : ''} erhalten.`,
    `Bitte überweise den Gesamtbetrag innert 5 Werktagen:`,
    ``,
    `Betrag: ${chf(d.endbetrag)}`,
    `Empfänger: ${d.kontoinhaber}`,
    `IBAN: ${d.iban}`,
    `Zahlungsreferenz: ${d.zahlungsreferenz}`,
    ``,
    `Wichtig: Gib die Zahlungsreferenz unbedingt im Verwendungszweck an.`,
    ``,
    `Sobald die Zahlung eingeht, bekommst du die Tickets als PDF.`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ].join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Gutschein — Käufer-Bestätigung ----------

export type GutscheinKaeuferData = {
  kaeuferName: string
  code: string
  wert: number
  empfaengerName?: string | null
  empfaengerEmail?: string | null
  ablaufDatum: string | null
}

export function gutscheinKaeuferTemplate(d: GutscheinKaeuferData): {
  subject: string
  html: string
  text: string
} {
  const subject = `Dein Gutschein ist da — ${d.code}`
  const preheader = `Der ${chf(d.wert)}-Gutschein für ${d.empfaengerName ?? 'dich'} ist einsatzbereit.`

  const geschenkHinweis = d.empfaengerEmail
    ? p(
        `Wir haben den Gutschein bereits parallel an <strong>${escapeHtml(d.empfaengerEmail)}</strong> geschickt. Du brauchst nichts weiter zu tun — das PDF hängt trotzdem auch an dieser Mail, falls du es selbst ausdrucken oder weiterleiten möchtest.`,
      )
    : p(
        `Das Gutschein-PDF hängt an dieser Mail. Du kannst es ausdrucken, per Messenger weiterleiten oder direkt bei dir selbst behalten.`,
      )

  const inner = `
    ${h1('Vielen Dank')}
    ${p(`Hallo ${escapeHtml(d.kaeuferName)},`)}
    ${p(
      `dein Mord&rsquo;Z&rsquo;Nacht-Gutschein ist bezahlt und einsatzbereit. ${d.empfaengerName ? `Wir wünschen <strong>${escapeHtml(d.empfaengerName)}</strong> einen unvergesslichen Krimi-Abend.` : ''}`,
    )}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Wert', chf(d.wert), COLORS.gold)}
        ${dataRow('Gutschein-Code', `<span style="font-family:monospace;letter-spacing:2px;">${escapeHtml(d.code)}</span>`, COLORS.gold)}
        ${d.empfaengerName ? dataRow('Für', escapeHtml(d.empfaengerName)) : ''}
        ${d.ablaufDatum ? dataRow('Gültig bis', escapeHtml(d.ablaufDatum)) : ''}
      </table>
    `)}

    ${geschenkHinweis}

    ${p('Der Gutschein ist online im Checkout einlösbar — für jedes Stück und jeden Termin auf mordznacht.com.')}

    ${cta('https://mordznacht.com/tickets', 'Zum Spielplan')}
  `

  const text = [
    `Vielen Dank — Gutschein ${d.code}`,
    ``,
    `Hallo ${d.kaeuferName},`,
    ``,
    `dein Gutschein über ${chf(d.wert)} ist einsatzbereit.`,
    `Gutschein-Code: ${d.code}`,
    d.empfaengerName ? `Für: ${d.empfaengerName}` : '',
    d.ablaufDatum ? `Gültig bis: ${d.ablaufDatum}` : '',
    ``,
    d.empfaengerEmail
      ? `Wir haben den Gutschein parallel an ${d.empfaengerEmail} geschickt.`
      : `Das PDF hängt an dieser Mail.`,
    ``,
    `Einlösung im Checkout auf https://mordznacht.com/tickets`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Gutschein — Empfänger-Geschenk ----------

export type GutscheinEmpfaengerData = {
  empfaengerName: string
  kaeuferName: string
  persoenlicheNachricht: string | null
  code: string
  wert: number
  ablaufDatum: string | null
}

export function gutscheinEmpfaengerTemplate(d: GutscheinEmpfaengerData): {
  subject: string
  html: string
  text: string
} {
  const subject = `${d.kaeuferName} schenkt dir einen Abend bei Mord'Z'Nacht`
  const preheader = `${chf(d.wert)} für einen Krimi-Dinner-Abend deiner Wahl.`

  const msgBlock = d.persoenlicheNachricht
    ? panel(
        `<div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:15px;color:${COLORS.foreground};white-space:pre-wrap;">&laquo; ${escapeHtml(d.persoenlicheNachricht)} &raquo;</div>
         <div style="margin-top:12px;font-size:12px;color:${COLORS.muted};">— ${escapeHtml(d.kaeuferName)}</div>`,
      )
    : ''

  const inner = `
    ${h1('Ein Geschenk für dich')}
    ${p(`Hallo ${escapeHtml(d.empfaengerName)},`)}
    ${p(
      `<strong>${escapeHtml(d.kaeuferName)}</strong> hat dir einen Abend bei Mord&rsquo;Z&rsquo;Nacht geschenkt — Dinner-Krimi-Theater im Herzen von Liechtenstein.`,
    )}

    ${msgBlock}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Wert', chf(d.wert), COLORS.gold)}
        ${dataRow('Gutschein-Code', `<span style="font-family:monospace;letter-spacing:2px;">${escapeHtml(d.code)}</span>`, COLORS.gold)}
        ${d.ablaufDatum ? dataRow('Gültig bis', escapeHtml(d.ablaufDatum)) : ''}
      </table>
    `)}

    ${p('Du kannst den Gutschein direkt beim Online-Checkout einlösen — wähle dein Stück und deinen Termin, im letzten Schritt gibst du den Code ein.')}

    ${cta('https://mordznacht.com/tickets', 'Termin auswählen')}

    ${p(`<span style="color:${COLORS.muted};font-size:13px;">Der Gutschein als PDF hängt an dieser Mail.</span>`)}
  `

  const text = [
    `${d.kaeuferName} schenkt dir einen Abend bei Mord'Z'Nacht`,
    ``,
    `Hallo ${d.empfaengerName},`,
    ``,
    d.persoenlicheNachricht
      ? `"${d.persoenlicheNachricht}"\n— ${d.kaeuferName}\n`
      : '',
    `Gutschein-Wert: ${chf(d.wert)}`,
    `Code: ${d.code}`,
    d.ablaufDatum ? `Gültig bis: ${d.ablaufDatum}` : '',
    ``,
    `Einlösen im Checkout auf https://mordznacht.com/tickets`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Kontakt-Benachrichtigung an Admin ----------

export type KontaktNotificationData = {
  name: string
  email: string
  telefon?: string | null
  betreff: string | null
  nachricht: string
}

export function kontaktNotificationTemplate(d: KontaktNotificationData): {
  subject: string
  html: string
  text: string
} {
  const subject = `[Kontakt] ${d.betreff ?? 'Neue Anfrage'} — ${d.name}`
  const preheader = `${d.name} (${d.email})`

  const inner = `
    ${h1('Neue Kontakt-Anfrage')}
    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Name', escapeHtml(d.name))}
        ${dataRow('E-Mail', `<a href="mailto:${escapeHtml(d.email)}" style="color:${COLORS.gold};">${escapeHtml(d.email)}</a>`)}
        ${d.telefon ? dataRow('Telefon', escapeHtml(d.telefon)) : ''}
        ${d.betreff ? dataRow('Betreff', escapeHtml(d.betreff)) : ''}
      </table>
    `)}
    ${p('Nachricht:')}
    ${panel(`<div style="white-space:pre-wrap;font-size:14px;">${escapeHtml(d.nachricht)}</div>`)}
  `

  const text = [
    `Neue Kontakt-Anfrage`,
    ``,
    `Name: ${d.name}`,
    `E-Mail: ${d.email}`,
    d.telefon ? `Telefon: ${d.telefon}` : '',
    d.betreff ? `Betreff: ${d.betreff}` : '',
    ``,
    `Nachricht:`,
    d.nachricht,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Warteliste — Bestätigung nach Eintragung ----------

export type WartelisteBestaetigungData = {
  vorname: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  anzahlTickets: number
}

export function wartelisteBestaetigungTemplate(d: WartelisteBestaetigungData): {
  subject: string
  html: string
  text: string
} {
  const subject = `Du stehst auf der Warteliste — ${d.eventName}`
  const preheader = `Wir melden uns, sobald Plätze frei werden.`

  const datumZeile = [
    d.eventDatum ?? null,
    d.eventUhrzeit ? `um ${d.eventUhrzeit} Uhr` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const inner = `
    ${h1('Du stehst auf der Warteliste')}
    ${p(`Hallo ${escapeHtml(d.vorname)},`)}
    ${p(
      `vielen Dank für dein Interesse an <strong>${escapeHtml(d.eventName)}</strong>${datumZeile ? ` am ${escapeHtml(datumZeile)}` : ''}. Der Abend ist aktuell ausverkauft — wir haben dich auf die Warteliste gesetzt.`,
    )}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Event', escapeHtml(d.eventName))}
        ${datumZeile ? dataRow('Datum', escapeHtml(datumZeile)) : ''}
        ${dataRow('Gewünschte Tickets', String(d.anzahlTickets))}
      </table>
    `)}

    ${p(
      `Sobald ein Platz frei wird, melden wir uns umgehend per Mail. Dann hast du <strong>24 Stunden</strong> Zeit zu buchen, bevor der Platz an die nächste Person auf der Warteliste geht.`,
    )}

    ${p(
      `<span style="color:${COLORS.muted};font-size:13px;">Du brauchst jetzt nichts weiter zu tun. Es fallen keine Kosten an — es ist nur eine Reservierung deines Interesses.</span>`,
    )}

    ${cta('https://mordznacht.com/tickets', 'Weitere Termine ansehen')}
  `

  const text = [
    `Du stehst auf der Warteliste — ${d.eventName}`,
    ``,
    `Hallo ${d.vorname},`,
    ``,
    `vielen Dank für dein Interesse an "${d.eventName}"${datumZeile ? ` am ${datumZeile}` : ''}.`,
    `Der Abend ist ausverkauft — du stehst jetzt auf der Warteliste.`,
    ``,
    `Gewünschte Tickets: ${d.anzahlTickets}`,
    ``,
    `Sobald ein Platz frei wird, melden wir uns per Mail. Dann hast du 24 Stunden Zeit zu buchen.`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ].join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Warteliste — Platz frei geworden ----------

export type WartelistePlatzFreiData = {
  vorname: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  restaurantName: string | null
  anzahlTickets: number
  buchungsUrl: string
  fristStunden: number
}

export function wartelistePlatzFreiTemplate(d: WartelistePlatzFreiData): {
  subject: string
  html: string
  text: string
} {
  const subject = `Ein Platz ist frei! — ${d.eventName}`
  const preheader = `Du hast ${d.fristStunden} Stunden Zeit, um zu buchen.`

  const datumZeile = [
    d.eventDatum ?? null,
    d.eventUhrzeit ? `um ${d.eventUhrzeit} Uhr` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const inner = `
    ${h1('Gute Neuigkeiten')}
    ${p(`Hallo ${escapeHtml(d.vorname)},`)}
    ${p(
      `ein Platz für <strong>${escapeHtml(d.eventName)}</strong>${datumZeile ? ` am ${escapeHtml(datumZeile)}` : ''} ist frei geworden — du bist an der Reihe.`,
    )}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Event', escapeHtml(d.eventName))}
        ${datumZeile ? dataRow('Datum', escapeHtml(datumZeile)) : ''}
        ${d.restaurantName ? dataRow('Ort', escapeHtml(d.restaurantName)) : ''}
        ${dataRow('Gewünschte Tickets', String(d.anzahlTickets))}
      </table>
    `)}

    ${p(
      `<strong style="color:${COLORS.gold};">Du hast ${d.fristStunden} Stunden Zeit, um zu buchen.</strong> Danach geht der Platz an die nächste Person auf der Warteliste.`,
    )}

    ${cta(d.buchungsUrl, 'Jetzt buchen')}

    ${p(
      `<span style="color:${COLORS.muted};font-size:13px;">Falls der Link nicht klickbar ist: ${escapeHtml(d.buchungsUrl)}</span>`,
    )}
  `

  const text = [
    `Ein Platz ist frei! — ${d.eventName}`,
    ``,
    `Hallo ${d.vorname},`,
    ``,
    `ein Platz für "${d.eventName}"${datumZeile ? ` am ${datumZeile}` : ''} ist frei geworden.`,
    ``,
    `Du hast ${d.fristStunden} Stunden Zeit, um zu buchen — danach geht der Platz an die nächste Person.`,
    ``,
    `Jetzt buchen: ${d.buchungsUrl}`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ].join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Event-Reminder (Kunden, X Tage vorher) ----------

export type EventReminderData = {
  buchungsnummerLabel: string
  kundeName: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  einlass: string | null
  restaurantName: string | null
  anzahlTickets: number
  tageBisEvent: number
}

export function eventReminderTemplate(d: EventReminderData): {
  subject: string
  html: string
  text: string
} {
  const tageText =
    d.tageBisEvent === 0
      ? 'heute'
      : d.tageBisEvent === 1
        ? 'morgen'
        : `in ${d.tageBisEvent} Tagen`

  const subject = `Erinnerung: ${d.eventName} — ${tageText}`
  const preheader = `Dein Krimi-Abend steht an. Hier nochmals alle Eckdaten.`

  const datumZeile = [
    d.eventDatum ?? null,
    d.eventUhrzeit ? `um ${d.eventUhrzeit} Uhr` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const einlassZeile = d.einlass ? `Einlass ab ${d.einlass} Uhr. ` : ''

  const inner = `
    ${h1(
      d.tageBisEvent === 0
        ? 'Heute Abend geht es los'
        : d.tageBisEvent === 1
          ? 'Morgen ist es so weit'
          : `Noch ${d.tageBisEvent} Tage`,
    )}
    ${p(`Hallo ${escapeHtml(d.kundeName)},`)}
    ${p(
      `eine kleine Erinnerung: dein gebuchter Krimi-Abend bei Mord&rsquo;Z&rsquo;Nacht steht ${tageText} an. Wir freuen uns auf euch.`,
    )}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Event', escapeHtml(d.eventName))}
        ${datumZeile ? dataRow('Datum', escapeHtml(datumZeile)) : ''}
        ${d.restaurantName ? dataRow('Ort', escapeHtml(d.restaurantName)) : ''}
        ${dataRow('Anzahl Tickets', String(d.anzahlTickets))}
        ${dataRow('Buchungsnummer', d.buchungsnummerLabel, COLORS.gold)}
      </table>
    `)}

    ${p(
      `${einlassZeile}Bring die Tickets ausgedruckt oder auf dem Smartphone mit — wir scannen am Einlass.`,
    )}

    ${p(
      `<span style="color:${COLORS.muted};font-size:13px;">Falls du doch nicht kommen kannst, melde dich bitte so bald wie möglich bei tickets@mordznacht.com.</span>`,
    )}
  `

  const text = [
    `Erinnerung: ${d.eventName} — ${tageText}`,
    ``,
    `Hallo ${d.kundeName},`,
    ``,
    `dein Krimi-Abend bei Mord'Z'Nacht steht ${tageText} an.`,
    ``,
    `Event: ${d.eventName}`,
    datumZeile ? `Datum: ${datumZeile}` : '',
    d.restaurantName ? `Ort: ${d.restaurantName}` : '',
    `Tickets: ${d.anzahlTickets}`,
    `Buchungsnummer: ${d.buchungsnummerLabel}`,
    ``,
    d.einlass ? `Einlass ab ${d.einlass} Uhr.` : '',
    `Bring die Tickets ausgedruckt oder auf dem Smartphone mit.`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Mindestbelegung — Admin-Warnung ----------

export type MindestbelegungWarnungData = {
  eventName: string
  eventDatum: string | null
  kontingentGesamt: number
  kontingentVerfuegbar: number
  gebuchteTickets: number
  schwelleProzent: number
  tageBisEvent: number
}

export function mindestbelegungWarnungTemplate(d: MindestbelegungWarnungData): {
  subject: string
  html: string
  text: string
} {
  const belegung = d.kontingentGesamt > 0
    ? Math.round((d.gebuchteTickets / d.kontingentGesamt) * 100)
    : 0

  const subject = `Mindestbelegung: ${escapeHtml(d.eventName)} — nur ${belegung}% belegt`
  const preheader = `${d.gebuchteTickets} von ${d.kontingentGesamt} Plätzen belegt (${d.tageBisEvent} Tage bis Event).`

  const inner = `
    ${h1('Mindestbelegung nicht erreicht')}
    ${p(`Das folgende Event liegt ${d.tageBisEvent} Tage vor Termin unter der Warnschwelle von ${d.schwelleProzent}%.`)}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Event', escapeHtml(d.eventName))}
        ${d.eventDatum ? dataRow('Datum', escapeHtml(d.eventDatum)) : ''}
        ${dataRow('Belegung', `${d.gebuchteTickets} / ${d.kontingentGesamt} (${belegung}%)`, belegung < d.schwelleProzent ? '#e74c3c' : COLORS.gold)}
        ${dataRow('Schwelle', `${d.schwelleProzent}%`)}
        ${dataRow('Tage bis Event', String(d.tageBisEvent))}
      </table>
    `)}

    ${p('Bitte prüfe, ob das Event durchgeführt oder abgesagt werden soll.')}

    ${cta('https://mordznacht.com/admin/events', 'Zum Admin-Dashboard')}
  `

  const text = [
    `Mindestbelegung nicht erreicht — ${d.eventName}`,
    ``,
    `${d.gebuchteTickets} von ${d.kontingentGesamt} Plätzen belegt (${belegung}%).`,
    `Schwelle: ${d.schwelleProzent}%`,
    d.eventDatum ? `Datum: ${d.eventDatum}` : '',
    `Tage bis Event: ${d.tageBisEvent}`,
    ``,
    `Bitte prüfe im Admin-Dashboard, ob das Event durchgeführt oder abgesagt werden soll.`,
    `https://mordznacht.com/admin/events`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

// ---------- Event-Absage — Kundenbenachrichtigung ----------

export type EventAbsageData = {
  vorname: string
  eventName: string
  eventDatum: string | null
  eventUhrzeit: string | null
  buchungsnummerLabel: string
  anzahlTickets: number
  endbetrag: number
  zahlungsmethode: string | null
  grund: string
  alternativeUrl: string
}

export function eventAbsageTemplate(d: EventAbsageData): {
  subject: string
  html: string
  text: string
} {
  const subject = `Event abgesagt — ${escapeHtml(d.eventName)} (${escapeHtml(d.buchungsnummerLabel)})`
  const preheader = `Leider müssen wir ${escapeHtml(d.eventName)} absagen. Deine Buchung wird erstattet.`

  const inner = `
    ${h1('Event abgesagt')}
    ${p(`Hallo ${escapeHtml(d.vorname)},`)}
    ${p(`es tut uns sehr leid — wir müssen das Event <strong>${escapeHtml(d.eventName)}</strong> leider absagen.`)}
    ${p(`Grund: ${escapeHtml(d.grund)}`)}

    ${panel(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${dataRow('Buchungsnummer', escapeHtml(d.buchungsnummerLabel), COLORS.gold)}
        ${dataRow('Event', escapeHtml(d.eventName))}
        ${d.eventDatum ? dataRow('Datum', escapeHtml(d.eventDatum)) : ''}
        ${dataRow('Anzahl Tickets', String(d.anzahlTickets))}
        ${dataRow('Erstattungsbetrag', chf(d.endbetrag), COLORS.gold)}
      </table>
    `)}

    ${p('Der Erstattungsbetrag wird dir in den nächsten Werktagen auf dem Zahlungsweg gutgeschrieben, über den du bezahlt hast.')}

    ${p('Wir würden uns freuen, dich bei einem anderen Termin begrüssen zu dürfen.')}

    ${cta(escapeHtml(d.alternativeUrl), 'Weitere Termine ansehen')}

    ${p(`<span style="color:${COLORS.muted};font-size:13px;">Fragen? Antworte einfach auf diese Mail oder schreibe an tickets@mordznacht.com.</span>`)}
  `

  const text = [
    `Event abgesagt — ${d.eventName}`,
    ``,
    `Hallo ${d.vorname},`,
    ``,
    `wir müssen das Event "${d.eventName}" leider absagen.`,
    `Grund: ${d.grund}`,
    ``,
    `Buchungsnummer: ${d.buchungsnummerLabel}`,
    d.eventDatum ? `Datum: ${d.eventDatum}` : '',
    `Tickets: ${d.anzahlTickets}`,
    `Erstattungsbetrag: ${chf(d.endbetrag)}`,
    ``,
    `Der Betrag wird dir in den nächsten Werktagen erstattet.`,
    ``,
    `Weitere Termine: ${d.alternativeUrl}`,
    ``,
    `Mord'Z'Nacht · https://mordznacht.com`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject, html: layout(subject, inner, preheader), text }
}

