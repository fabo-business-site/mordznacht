import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type HeadingProps = {
  as?: 'h1' | 'h2' | 'h3' | 'h4'
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  eyebrow?: string
  className?: string
  children: ReactNode
}

const sizeClasses = {
  sm: 'text-2xl sm:text-3xl',
  md: 'text-3xl sm:text-4xl',
  lg: 'text-4xl sm:text-5xl',
  xl: 'text-5xl sm:text-6xl',
  '2xl': 'text-5xl sm:text-7xl',
}

/**
 * Headline-Komponente im theatralischen Serif-Stil.
 * `eyebrow` rendert eine goldene Vor-Zeile im Sperrsatz darüber.
 */
export function Heading({
  as: Tag = 'h2',
  size = 'lg',
  eyebrow,
  className,
  children,
}: HeadingProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {eyebrow ? (
        <p className="font-sans text-xs uppercase tracking-[0.3em] text-bordeaux-light sm:text-sm">
          {eyebrow}
        </p>
      ) : null}
      <Tag className={cn('font-serif text-foreground', sizeClasses[size])}>
        {children}
      </Tag>
    </div>
  )
}
