import Link from 'next/link'
import { Container } from '@/components/ui/Container'
import { siteConfig } from '@/lib/seo/siteConfig'
import { publicNav } from '@/lib/nav/navigation'
import { MobileNav } from './MobileNav'
import { HeaderDesktopNav } from './HeaderDesktopNav'

/**
 * Öffentlicher Header — Server Component.
 * Enthält Logo, Desktop-Navigation und delegiert das Mobile-Menü an MobileNav.
 */
export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-bordeaux-light/10 bg-background/85 backdrop-blur-md">
      <Container size="xl">
        <div className="flex h-16 items-center justify-between gap-4 sm:h-20">
          {/* Logo */}
          <Link
            href="/"
            className="group flex items-center gap-2 font-serif text-xl text-foreground transition hover:text-bordeaux-light sm:text-2xl"
            aria-label={`${siteConfig.name} Startseite`}
          >
            <span className="text-bordeaux-light">◆</span>
            <span>{siteConfig.name}</span>
          </Link>

          {/* Desktop-Navigation */}
          <HeaderDesktopNav items={publicNav} />

          {/* Login (Desktop) */}
          <div className="hidden lg:flex">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-bordeaux-light/60 px-5 font-sans text-sm font-medium text-bordeaux-light transition hover:bg-gold hover:text-background focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Anmelden
            </Link>
          </div>

          {/* Mobile-Menü */}
          <MobileNav items={publicNav} siteName={siteConfig.name} />
        </div>
      </Container>
    </header>
  )
}
