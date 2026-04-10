# Go-Live Checkliste — Mord'Z'Nacht

Kurzreferenz für den Produktiv-Launch. Abhaken vor dem ersten echten
Ticket-Verkauf.

## 1. Environment-Variablen (Vercel → Project → Settings → Environment Variables)

Alle Einträge **Production**-Scope. Preview nur sofern explizit erwähnt.

### Authentifizierung (NextAuth)

- [ ] `AUTH_SECRET` — zufälliger 32+ Byte String (`openssl rand -base64 32`)
- [ ] `AUTH_URL` — `https://mordznacht.com`
- [ ] `AUTH_TRUST_HOST` — `true`

### Airtable

- [ ] `AIRTABLE_API_KEY` — Personal Access Token mit Scopes `data.records:read`,
      `data.records:write` auf der Produktions-Base
- [ ] `AIRTABLE_BASE_ID` — `appXXXXXXXXXXXXXX`

### Stripe

- [ ] `STRIPE_SECRET_KEY` — `sk_live_...`
- [ ] `STRIPE_WEBHOOK_SECRET` — aus dem Webhook-Endpunkt in Stripe-Dashboard
- [ ] `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — `pk_live_...`

### Mail (Resend)

- [ ] `RESEND_API_KEY`
- [ ] `MAIL_FROM` — `Mord'Z'Nacht <tickets@mordznacht.com>`
- [ ] `MAIL_ADMIN_RECIPIENTS` — kommagetrennte Admin-Emails für Kontakt-Anfragen

### Cloudinary (PDF-Archiv)

- [ ] `CLOUDINARY_CLOUD_NAME`
- [ ] `CLOUDINARY_API_KEY`
- [ ] `CLOUDINARY_API_SECRET`

### Cron

- [ ] `CRON_SECRET` — zufälliger String, wird von Vercel automatisch als
      `Authorization: Bearer $CRON_SECRET` gesetzt

### Sonstiges

- [ ] `NEXT_PUBLIC_SITE_URL` — `https://mordznacht.com`

## 2. DNS & Domain

- [ ] Domain `mordznacht.com` in Vercel verifiziert
- [ ] `www.mordznacht.com` → Redirect auf Apex
- [ ] SSL-Zertifikat aktiv (automatisch via Vercel)
- [ ] Email-DNS: SPF / DKIM / DMARC für Resend-Versand gesetzt

## 3. Stripe

- [ ] Webhook-Endpoint `https://mordznacht.com/api/webhooks/stripe` angelegt
- [ ] Events: `checkout.session.completed`, `payment_intent.succeeded`,
      `charge.refunded`
- [ ] Test-Zahlung mit echter Karte (kleiner Betrag) → Buchung, Mail, PDF geprüft
- [ ] Refund-Test → Storno-Flow verifiziert

## 4. Airtable

- [ ] Tabellen-Schema entspricht `lib/airtable/*` Definitionen
- [ ] Mindestens ein Super-Admin-Account mit Passwort-Hash (bcrypt) angelegt
- [ ] Mindestens ein publiziertes Stück + Event (Status „Aktiv") für Smoke-Test
- [ ] Einstellungen-Tabelle initial befüllt (Storno-Frist, Scanner-Flag, etc.)

## 5. Cron

- [ ] `vercel.json` deployt — Cron `/api/cron/reminders` täglich 08:00 UTC
- [ ] Manueller Test:
      `curl -H "Authorization: Bearer $CRON_SECRET" \
      https://mordznacht.com/api/cron/reminders?dryRun=1`
      → erwartet `{ ok: true, dryRun: true, summary: {...} }`

## 6. SEO / Crawling

- [ ] `https://mordznacht.com/robots.txt` erreichbar, Admin-Pfade disallowed
- [ ] `https://mordznacht.com/sitemap.xml` enthält Static + Stücke + News
- [ ] Google Search Console verifiziert, Sitemap eingereicht
- [ ] Social-Preview (OG-Image) auf Facebook-Debugger und Twitter-Card-Validator
      geprüft
- [ ] JSON-LD auf Startseite / Stück-Detail / Event-Detail / News-Detail via
      Rich-Results-Test grün

## 7. Security-Header

Beim Aufruf von `https://mordznacht.com/` prüfen (F12 → Network → Response Headers):

- [ ] `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- [ ] `X-Frame-Options: SAMEORIGIN`
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`

## 8. Smoke-Tests (End-to-End)

- [ ] Startseite lädt, Hero sichtbar, Stücke & Events aus Airtable
- [ ] `/stuecke/[slug]` + `/news/[slug]` rendern via ISR (max 5 Min alt)
- [ ] Ticket-Kauf via Stripe bis Bestätigungs-Mail mit PDF
- [ ] Ticket-Kauf via LLB → Admin-Confirm → Bestätigungs-Mail mit PDF
- [ ] Gutschein-Kauf → Käufer-Mail + Empfänger-Mail mit PDF
- [ ] Kontakt-Formular → Admin-Notification
- [ ] Login als Super-Admin → `/admin` → alle Menüpunkte geladen
- [ ] Login als Schauspieler → `/schauspieler/dashboard`
- [ ] QR-Scanner (Einlass) prüft echte Ticket-ID

## 9. Monitoring

- [ ] Vercel Analytics aktiv (`@vercel/analytics`)
- [ ] Vercel Speed Insights aktiv (`@vercel/speed-insights`)
- [ ] Lighthouse-Audit (mobil) ≥ 90 Performance / 100 SEO / 100 Best Practices
- [ ] Error-Logs: Vercel Runtime Logs einmal gesichtet, keine unerwarteten
      500er

## 10. Legal

- [ ] Impressum aktuell (Adresse, Kontakt, Verantwortliche Person)
- [ ] Datenschutzerklärung inkl. Stripe, Resend, Cloudinary, Vercel Analytics
- [ ] AGB mit Storno-Fristen konsistent zu Einstellungen
- [ ] Cookie-Hinweis (sofern Analytics ohne Anonymisierung)

---

**Letzter Schritt**: `git tag v1.0.0` und Release-Notes im Repo notieren.
