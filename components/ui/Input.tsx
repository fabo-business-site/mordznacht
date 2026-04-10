import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  error?: boolean
}

/**
 * Basis-Input im dunklen Theater-Stil. Mindesthöhe 48px für Mobile-Touch.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, error, type = 'text', ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'w-full min-h-[48px] rounded-sm border bg-[#0c0c0c] px-4 py-2 font-sans text-base text-foreground placeholder:text-foreground/40 transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:cursor-not-allowed disabled:opacity-50',
        error
          ? 'border-bordeaux-light focus:border-bordeaux-light'
          : 'border-bordeaux-light/20 focus:border-bordeaux-light/60',
        className,
      )}
      {...props}
    />
  )
})
