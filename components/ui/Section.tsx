import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type SectionProps = {
  id?: string
  className?: string
  tone?: 'default' | 'dark' | 'darker'
  spacing?: 'sm' | 'md' | 'lg'
  children: ReactNode
  'aria-label'?: string
  'aria-labelledby'?: string
}

const toneClasses = {
  default: 'bg-background',
  dark: 'bg-[#0c0c0c]',
  darker: 'bg-[#080808]',
}

const spacingClasses = {
  sm: 'py-10 sm:py-14',
  md: 'py-16 sm:py-24',
  lg: 'py-20 sm:py-32',
}

export function Section({
  id,
  className,
  tone = 'default',
  spacing = 'md',
  children,
  ...aria
}: SectionProps) {
  return (
    <section
      id={id}
      className={cn(toneClasses[tone], spacingClasses[spacing], className)}
      {...aria}
    >
      {children}
    </section>
  )
}
