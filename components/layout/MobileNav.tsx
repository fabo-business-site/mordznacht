'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils/cn'
import type { NavItem } from '@/lib/nav/navigation'

type MobileNavProps = {
  items: NavItem[]
  siteName: string
}

/**
 * Vollflächiges Mobile-Navigation-Overlay.
 * - Hamburger-Button (≥44×44px Touch-Target)
 * - Slide-in von rechts, dunkles theatralisches Overlay
 * - Schliesst bei Route-Wechsel, Esc-Taste, Klick auf Link
 * - Body-Scroll-Lock wenn offen
 */
export function MobileNav({ items, siteName }: MobileNavProps) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  // Schliessen wenn sich der Pfad ändert
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // Esc-Taste schliesst das Menü
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Body-Scroll sperren, solange das Menü offen ist
  useEffect(() => {
    if (open) {
      const previous = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = previous
      }
    }
  }, [open])

  return (
    <>
      <button
        type="button"
        aria-label={open ? 'Menü schliessen' : 'Menü öffnen'}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground transition hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold lg:hidden"
      >
        <HamburgerIcon open={open} />
      </button>

      {/* Overlay Hintergrund */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-black/80 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0',
        )}
      />

      {/* Drawer */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Hauptnavigation"
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-bordeaux-light/20 bg-background shadow-2xl transition-transform duration-300 ease-out lg:hidden',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-bordeaux-light/20 px-6 py-5">
          <span className="font-serif text-xl text-foreground">
            {siteName}
          </span>
          <button
            type="button"
            aria-label="Menü schliessen"
            onClick={() => setOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground transition hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-6 py-8">
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/' && pathname?.startsWith(item.href))
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex min-h-[52px] items-center gap-3 border-b border-bordeaux-light/10 font-serif text-2xl transition-colors',
                      active
                        ? 'text-bordeaux-light'
                        : 'text-foreground/90 hover:text-bordeaux-light',
                    )}
                  >
                    <span>{item.label}</span>
                    {item.badge ? (
                      <span className="inline-flex items-center rounded-sm border border-bordeaux-light/40 px-2 py-0.5 font-sans text-[10px] uppercase tracking-wider text-bordeaux-light/90">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-bordeaux-light/20 px-6 py-5">
          <Link
            href="/login"
            className="flex min-h-[48px] items-center justify-center rounded-sm bg-bordeaux px-6 font-sans text-base font-medium text-foreground transition hover:bg-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Anmelden
          </Link>
        </div>
      </div>
    </>
  )
}

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line
        x1="3"
        y1="7"
        x2="21"
        y2="7"
        className={cn(
          'origin-center transition-transform duration-300',
          open && 'translate-y-[5px] rotate-45',
        )}
      />
      <line
        x1="3"
        y1="12"
        x2="21"
        y2="12"
        className={cn('transition-opacity duration-200', open && 'opacity-0')}
      />
      <line
        x1="3"
        y1="17"
        x2="21"
        y2="17"
        className={cn(
          'origin-center transition-transform duration-300',
          open && '-translate-y-[5px] -rotate-45',
        )}
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  )
}
