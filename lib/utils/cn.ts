import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Kombiniert Klassennamen und löst Tailwind-Konflikte auf.
 * Verwendung: cn('px-4', condition && 'bg-bordeaux', className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
