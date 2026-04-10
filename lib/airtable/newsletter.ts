/**
 * Newsletter-Abonnenten-Wrapper für die Airtable-Tabelle "Newsletter".
 *
 * Wird vom öffentlichen Kontaktformular (Opt-In-Checkbox) und vom Checkout
 * genutzt. Setzt standardmässig den Tag "website-optin" für neue Abonnenten
 * über das Website-Formular. Die eigentliche Mailchimp-Synchronisation
 * läuft asynchron via n8n-Workflow (siehe ZUSATZ_NEWSLETTER.md).
 */

import { createOne, findOne, updateOne, eq } from './client'
import { TABLES } from './tables'

export type NewsletterQuelle =
  | 'flyer'
  | 'website'
  | 'manuell'
  | 'ticket-kaeufer'
  | 'import-alt'

type NewsletterFields = {
  Email?: string
  Vorname?: string
  Nachname?: string
  OptInMethode?: NewsletterQuelle
  OptInDatum?: string
  MailchimpStatus?: 'subscribed' | 'unsubscribed' | 'cleaned' | 'pending'
  MailchimpTag?: string
  Telefon?: string
  Notizen?: string
  Aktiv?: boolean
}

/**
 * Meldet eine E-Mail für den Newsletter an.
 * - Existiert der Eintrag bereits UND ist aktiv → no-op (kein Fehler).
 * - Existiert der Eintrag, ist aber inaktiv → reaktivieren.
 * - Existiert nicht → neu anlegen.
 */
export async function newsletterAnmelden(params: {
  email: string
  vorname?: string
  nachname?: string
  quelle?: NewsletterQuelle
  tag?: string
}): Promise<{ created: boolean; reactivated: boolean }> {
  const email = params.email.trim().toLowerCase()
  const quelle = params.quelle ?? 'website'
  const tag = params.tag ?? `${quelle}-optin`
  const today = new Date().toISOString().slice(0, 10)

  const existing = await findOne<NewsletterFields>(
    TABLES.Newsletter,
    eq('Email', email),
  )

  if (existing) {
    if (existing.fields.Aktiv) {
      return { created: false, reactivated: false }
    }
    await updateOne<NewsletterFields>(TABLES.Newsletter, existing.id, {
      Aktiv: true,
      MailchimpStatus: 'pending',
    })
    return { created: false, reactivated: true }
  }

  await createOne<NewsletterFields>(TABLES.Newsletter, {
    Email: email,
    Vorname: params.vorname,
    Nachname: params.nachname,
    OptInMethode: quelle,
    OptInDatum: today,
    MailchimpStatus: 'pending',
    MailchimpTag: tag,
    Aktiv: true,
  })

  return { created: true, reactivated: false }
}

export async function newsletterAbmelden(email: string): Promise<boolean> {
  const existing = await findOne<NewsletterFields>(
    TABLES.Newsletter,
    eq('Email', email.trim().toLowerCase()),
  )
  if (!existing) return false
  await updateOne<NewsletterFields>(TABLES.Newsletter, existing.id, {
    Aktiv: false,
    MailchimpStatus: 'unsubscribed',
  })
  return true
}
