import type { ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type ContainerProps = {
  as?: ElementType
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  className?: string
  children: ReactNode
}

const sizeClasses = {
  sm: 'max-w-2xl',
  md: 'max-w-4xl',
  lg: 'max-w-6xl',
  xl: 'max-w-7xl',
  full: 'max-w-none',
}

export function Container({
  as: Tag = 'div',
  size = 'lg',
  className,
  children,
}: ContainerProps) {
  return (
    <Tag
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        sizeClasses[size],
        className,
      )}
    >
      {children}
    </Tag>
  )
}
