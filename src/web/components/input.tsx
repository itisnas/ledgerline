import { use, type ComponentProps } from 'react'
import { FOCUS_RING } from '@/web/components/focus-ring'
import { Input as ShadcnInput } from '@/web/components/ui/input'
import { cn } from '@/web/lib/utils'
import { ReadOnly } from './read-only'

/** shadcn's Input as the boards draw a text field: 32px, 8px radius, control border, table text. */
export function Input({ className, ...props }: ComponentProps<typeof ShadcnInput>) {
  return (
    <ShadcnInput
      className={cn(
        'rounded-lg border-control bg-surface text-table text-ink placeholder:text-ink-muted focus-visible:border-primary-text aria-invalid:border-danger aria-invalid:ring-0 dark:aria-invalid:border-danger dark:aria-invalid:ring-0 read-only:border-line read-only:bg-paper md:text-table',
        FOCUS_RING,
        className,
      )}
      {...props}
      readOnly={use(ReadOnly) || props.readOnly}
    />
  )
}
