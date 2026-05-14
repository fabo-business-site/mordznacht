import React, { type ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type FormFieldProps = {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
  children: ReactNode
}

/**
 * Label + Hilfetext + Fehlermeldung in einem Block. Wrappt typischerweise
 * einen Input / Select / Textarea. Verwendet für alle Formulare.
 */
export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label
        htmlFor={htmlFor}
        className="font-sans text-sm font-medium text-foreground/90"
      >
        {label}
        {required ? (
          <span className="ml-1 text-bordeaux-light" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
            'aria-describedby':
              [
                error ? `${htmlFor}-error` : null,
                hint ? `${htmlFor}-hint` : null,
              ]
                .filter(Boolean)
                .join(' ') || undefined,
            'aria-invalid': error ? true : undefined,
          })
        }
        return child
      })}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="font-sans text-xs text-bordeaux-text"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="font-sans text-xs text-foreground/60">{hint}</p>
      ) : null}
    </div>
  )
}
