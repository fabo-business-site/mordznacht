import { cn } from '@/lib/utils/cn'

type DividerProps = {
  width?: 'sm' | 'md' | 'lg' | 'full'
  className?: string
  /** Horizontale Ausrichtung wenn kein full width */
  align?: 'left' | 'center' | 'right'
}

const widthClasses = {
  sm: 'w-24',
  md: 'w-48',
  lg: 'w-64',
  full: 'w-full',
}

const alignClasses = {
  left: 'mr-auto',
  center: 'mx-auto',
  right: 'ml-auto',
}

/**
 * Dekorative Gold-Trennlinie im Theater-Stil.
 */
export function Divider({
  width = 'md',
  align = 'center',
  className,
}: DividerProps) {
  return (
    <hr
      role="separator"
      className={cn(widthClasses[width], alignClasses[align], className)}
    />
  )
}
