/**
 * Gutschein-Fulfill-Orchestrator.
 *
 * Wird aus dem Stripe-Webhook aufgerufen, sobald eine `kind=gutschein`-
 * Session bezahlt ist. Schritte:
 *
 *   1. Gutschein-Record in Airtable anlegen (mit frisch generiertem Code)
 *   2. PDF rendern (brand-konformes A4)
 *   3. Mail an den Käufer senden (PDF als Anhang)
 *   4. Wenn eine Empfänger-E-Mail angegeben ist: zusätzliche Mail an
 *      den Empfänger senden
 *
 * Idempotenz wird an der Stripe-SessionId festgemacht — der Webhook
 * retryed, wenn wir 5xx zurückgeben, deshalb prüfen wir auf einen
 * bereits vorhandenen Gutschein mit passender Zahlungsreferenz.
 */

import type Stripe from 'stripe'
import { createGutschein, type Gutschein } from '@/lib/airtable'
import { findOne } from '@/lib/airtable/client'
import { TABLES } from '@/lib/airtable/tables'
import { buildGutscheinPdf } from './pdf'
import {
  sendGutscheinEmpfaenger,
  sendGutscheinKaeufer,
} from '@/lib/mail/send'

function formatDatum(d: Date | null): string | null {
  if (!d) return null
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

export async function fulfillGutscheinFromSession(
  session: Stripe.Checkout.Session,
): Promise<{ gutschein: Gutschein; reused: boolean }> {
  const m = session.metadata ?? {}
  const wert = Number(m.wert ?? '0')
  const kaeuferName = m.kaeuferName ?? 'Gast'
  const kaeuferEmail = m.kaeuferEmail ?? (session.customer_email ?? '')
  const empfaengerName = m.empfaengerName ?? undefined
  const empfaengerEmail = m.empfaengerEmail ?? undefined
  const persoenlicheNachricht = m.persoenlicheNachricht ?? undefined

  if (!wert || wert <= 0) {
    throw new Error('Gutschein-Session ohne gültigen Wert.')
  }
  if (!kaeuferEmail) {
    throw new Error('Gutschein-Session ohne Käufer-E-Mail.')
  }

  const zahlungsreferenz = String(session.payment_intent ?? session.id)

  // Idempotenz-Check: existiert bereits ein Gutschein mit dieser
  // Zahlungsreferenz? Dann nur die Mails erneut schicken (falls nötig).
  const escaped = zahlungsreferenz.replace(/"/g, '\\"')
  const existing = await findOne<{
    Code?: string
    Wert?: number
    Kaeufer_Name?: string
    Kaeufer_Email?: string
    Empfaenger_Name?: string
    Empfaenger_Email?: string
    Persoenliche_Nachricht?: string
    Ablauf_am?: string
  }>(
    TABLES.Gutscheine,
    `{Zahlungsreferenz} = "${escaped}"`,
  ).catch(() => null)

  let gutschein: Gutschein
  let reused = false

  if (existing) {
    reused = true
    gutschein = {
      id: existing.id,
      code: existing.fields.Code ?? '',
      wert: existing.fields.Wert ?? 0,
      wertVerbleibend: existing.fields.Wert ?? 0,
      status: 'Aktiv',
      kaeuferName: existing.fields.Kaeufer_Name ?? kaeuferName,
      kaeuferEmail: existing.fields.Kaeufer_Email ?? kaeuferEmail,
      empfaengerName: existing.fields.Empfaenger_Name ?? empfaengerName ?? null,
      empfaengerEmail:
        existing.fields.Empfaenger_Email ?? empfaengerEmail ?? null,
      persoenlicheNachricht:
        existing.fields.Persoenliche_Nachricht ?? persoenlicheNachricht ?? null,
      erstelltAm: null,
      ablaufAm: existing.fields.Ablauf_am
        ? new Date(existing.fields.Ablauf_am)
        : null,
    }
  } else {
    gutschein = await createGutschein({
      wert,
      kaeuferName,
      kaeuferEmail,
      empfaengerName,
      empfaengerEmail,
      persoenlicheNachricht,
      zahlungsreferenz,
    })
  }

  const pdfBuffer = await buildGutscheinPdf({
    code: gutschein.code,
    wert: gutschein.wert,
    kaeuferName: gutschein.kaeuferName ?? kaeuferName,
    empfaengerName: gutschein.empfaengerName,
    persoenlicheNachricht: gutschein.persoenlicheNachricht,
    ablaufAm: gutschein.ablaufAm,
  })

  const ablaufDatum = formatDatum(gutschein.ablaufAm)

  // Käufer-Mail immer.
  await sendGutscheinKaeufer({
    to: gutschein.kaeuferEmail ?? kaeuferEmail,
    pdfBuffer,
    data: {
      kaeuferName: gutschein.kaeuferName ?? kaeuferName,
      code: gutschein.code,
      wert: gutschein.wert,
      empfaengerName: gutschein.empfaengerName,
      empfaengerEmail: gutschein.empfaengerEmail,
      ablaufDatum,
    },
  }).catch((err) =>
    console.error('[gutschein/fulfill] Käufer-Mail fehlgeschlagen', err),
  )

  // Empfänger-Mail nur, wenn eine Adresse angegeben wurde.
  if (gutschein.empfaengerEmail) {
    await sendGutscheinEmpfaenger({
      to: gutschein.empfaengerEmail,
      pdfBuffer,
      data: {
        empfaengerName: gutschein.empfaengerName ?? 'Gast',
        kaeuferName: gutschein.kaeuferName ?? kaeuferName,
        persoenlicheNachricht: gutschein.persoenlicheNachricht,
        code: gutschein.code,
        wert: gutschein.wert,
        ablaufDatum,
      },
    }).catch((err) =>
      console.error('[gutschein/fulfill] Empfänger-Mail fehlgeschlagen', err),
    )
  }

  return { gutschein, reused }
}
