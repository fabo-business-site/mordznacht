import Link from 'next/link'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

type BaseProps = {
  variant?: Variant
  size?: Size
  fullWidth?: boolean
  children: ReactNode
  className?: string
}

type ButtonAsButton = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProps> & {
    href?: undefined
  }

type ButtonAsLink = BaseProps & {
  href: string
  external?: boolean
  'aria-label'?: string
}

export type ButtonProps = ButtonAsButton | ButtonAsLink

const baseClasses =
  'inline-flex items-center justify-center gap-2 font-sans font-medium rounded-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none'

// Alle Grössen erfüllen das 44×44px Mobile-Touch-Target-Minimum
const sizeClasses: Record<Size, string> = {
  sm: 'min-h-[44px] px-4 text-sm',
  md: 'min-h-[48px] px-6 text-base',
  lg: 'min-h-[56px] px-8 text-lg',
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-bordeaux text-foreground hover:bg-bordeaux-light',
  secondary:
    'border border-bordeaux-light text-bordeaux-light hover:bg-gold hover:text-background',
  ghost: 'text-foreground/90 hover:text-bordeaux-light',
}

export const Button = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  ButtonProps
>(function Button(props, ref) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    className,
    children,
  } = props

  const classes = cn(
    baseClasses,
    sizeClasses[size],
    variantClasses[variant],
    fullWidth && 'w-full',
    className,
  )

  if ('href' in props && props.href !== undefined) {
    const { href, external, ...rest } = props
    if (external) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          className={classes}
          target="_blank"
          rel="noopener noreferrer"
          {...(rest as object)}
        >
          {children}
        </a>
      )
    }
    return (
      <Link
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        className={classes}
        aria-label={(rest as Record<string, unknown>)['aria-label'] as string | undefined}
      >
        {children}
      </Link>
    )
  }

  const { ...buttonProps } = props as ButtonAsButton
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      className={classes}
      {...buttonProps}
    >
      {children}
    </button>
  )
})
