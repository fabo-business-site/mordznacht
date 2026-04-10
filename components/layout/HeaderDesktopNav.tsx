'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/cn'
import type { NavItem } from '@/lib/nav/navigation'

/**
 * Desktop-Navigation im Header. Client Component, damit der aktive Link
 * über usePathname hervorgehoben werden kann.
 */
export function HeaderDesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Hauptnavigation" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== '/' && pathname?.startsWith(item.href))
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 px-3 font-sans text-sm font-medium transition-colors',
                  active
                    ? 'text-bordeaux-light'
                    : 'text-foreground/80 hover:text-bordeaux-light',
                )}
              >
                <span>{item.label}</span>
                {item.badge ? (
                  <span className="inline-flex items-center rounded-sm border border-bordeaux-light/40 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-bordeaux-light/90">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
