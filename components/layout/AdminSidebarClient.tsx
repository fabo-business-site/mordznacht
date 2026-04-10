'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils/cn'
import type { NavItem } from '@/lib/nav/navigation'
import type { Role } from '@/lib/auth/roles'
import { siteConfig } from '@/lib/seo/siteConfig'

type Props = {
  items: NavItem[]
  userName?: string
  rollen: Role[]
}

/**
 * Admin-Sidebar:
 * - Desktop: fest an der linken Seite, 256px breit
 * - Mobile: standardmässig eingeklappt, öffnet per Button in einem Drawer
 * - Gemeinsames DOM, per Tailwind-Klassen unterschieden
 */
export function AdminSidebarClient({ items, userName, rollen }: Props) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      {/* Mobile Top-Bar (nur <lg sichtbar) */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-admin-border bg-admin-bg px-4 py-3 lg:hidden">
        <Link
          href="/admin"
          className="flex items-center gap-2 font-serif text-lg text-foreground"
        >
          <span className="text-bordeaux-light">◆</span>
          <span>{siteConfig.name}</span>
          <span className="text-xs uppercase tracking-widest text-bordeaux-light/70">
            Admin
          </span>
        </Link>
        <button
          type="button"
          aria-label={open ? 'Menü schliessen' : 'Menü öffnen'}
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground transition hover:text-bordeaux-light focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? (
              <>
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="7" x2="21" y2="7" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="17" x2="21" y2="17" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Overlay (Mobile) */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-30 bg-black/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0',
        )}
      />

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        aria-label="Admin-Navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-admin-border bg-admin-bg transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Brand */}
        <div className="hidden items-center gap-2 border-b border-admin-border px-6 py-5 lg:flex">
          <span className="text-xl text-bordeaux-light">◆</span>
          <div className="flex flex-col">
            <span className="font-serif text-lg text-foreground leading-tight">
              {siteConfig.name}
            </span>
            <span className="font-sans text-xs uppercase tracking-[0.2em] text-bordeaux-light/70">
              Admin
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-6">
          {items.length === 0 ? (
            <p className="px-3 text-sm text-foreground/50">
              Keine Bereiche verfügbar.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== '/admin' &&
                    pathname?.startsWith(item.href)) ||
                  (item.href === '/admin' && pathname === '/admin')
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-[44px] items-center rounded-sm px-3 font-sans text-sm transition-colors',
                        active
                          ? 'bg-bordeaux/15 text-bordeaux-light'
                          : 'text-foreground/80 hover:bg-admin-surface hover:text-bordeaux-light',
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </nav>

        {/* User-Block */}
        <div className="border-t border-admin-border px-6 py-5">
          <p className="truncate font-sans text-sm text-foreground/90">
            {userName ?? 'Nicht angemeldet'}
          </p>
          <p className="mt-1 truncate font-sans text-xs text-foreground/50">
            {rollen.length > 0 ? rollen.join(', ') : 'keine Rolle'}
          </p>
        </div>
      </aside>
    </>
  )
}
