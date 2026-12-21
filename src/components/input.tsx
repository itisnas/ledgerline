import type { ComponentProps } from 'react'
import { FOCUS_RING } from '@/components/focus-ring'
import { Input as ShadcnInput } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/** shadcn's Input as the boards draw a text field: 32px, 8px radius, control border, table text. */
export function Input({ className, ...props }: ComponentProps<typeof ShadcnInput>) {
  return (
    <ShadcnInput
      className={cn(
        'rounded-lg border-control bg-surface text-table text-ink placeholder:text-ink-muted focus-visible:border-primary-text md:text-table',
        FOCUS_RING,
        className,
      )}
      {...props}
    />
  )
}
