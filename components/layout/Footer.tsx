import Link from 'next/link'
import { Container } from '@/components/ui/Container'
import { Divider } from '@/components/ui/Divider'
import { siteConfig } from '@/lib/seo/siteConfig'

type FooterLink = { label: string; href: string; external?: boolean }
type FooterSection = { title: string; links: FooterLink[] }

const sections: FooterSection[] = [
  {
    title: 'Angebot',
    links: [
      { label: 'Stücke', href: '/stuecke' },
      { label: 'Tickets', href: '/tickets' },
      { label: 'Gutscheine', href: '/gutscheine' },
    ],
  },
  {
    title: 'Über uns',
    links: [
      { label: 'Team', href: '/team' },
      { label: 'Fotos', href: '/fotos' },
      { label: 'News', href: '/news' },
      { label: 'Kontakt', href: '/kontakt' },
    ],
  },
  {
    title: 'Rechtliches',
    links: [
      { label: 'FAQ', href: '/faq' },
      { label: 'Impressum', href: '/impressum' },
      { label: 'Datenschutz', href: '/datenschutz' },
      { label: 'AGB', href: '/agb' },
    ],
  },
]

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-bordeaux-light/20 bg-[#080808] text-foreground/80">
      <Container size="xl" className="py-14 sm:py-20">
        {/* Brand + Claim */}
        <div className="mb-10 text-center sm:mb-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-serif text-2xl text-foreground transition hover:text-bordeaux-light"
          >
            <span className="text-bordeaux-light">◆</span>
            <span>{siteConfig.name}</span>
          </Link>
          <p className="mt-3 text-sm uppercase tracking-[0.25em] text-bordeaux-light/80">
            Krimidinner-Theater
          </p>
          <Divider className="mt-6" width="sm" />
        </div>

        {/* Sitemap-Sektionen */}
        <div className="grid gap-10 sm:grid-cols-3 sm:gap-8">
          {sections.map((section) => (
            <nav
              key={section.title}
              aria-labelledby={`footer-${section.title}`}
              className="text-center sm:text-left"
            >
              <h2
                id={`footer-${section.title}`}
                className="mb-4 font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light"
              >
                {section.title}
              </h2>
              <ul className="flex flex-col gap-2">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-[44px] items-center font-sans text-sm text-foreground/75 transition hover:text-bordeaux-light"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Social + Region */}
        <div className="mt-12 flex flex-col items-center gap-4 border-t border-bordeaux-light/10 pt-8 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="font-sans text-xs text-foreground/60">
            © {year} {siteConfig.name} · Ostschweiz · Liechtenstein · Rheintal
          </p>
          <div className="flex items-center gap-4">
            <a
              href={siteConfig.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground/70 transition hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <InstagramIcon />
            </a>
            <a
              href={siteConfig.social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground/70 transition hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <FacebookIcon />
            </a>
          </div>
        </div>
      </Container>
    </footer>
  )
}

function InstagramIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  )
}
