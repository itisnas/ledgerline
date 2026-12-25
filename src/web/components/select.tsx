import { use, type ComponentProps } from 'react'
import {
  SelectContent as ShadcnContent,
  SelectItem as ShadcnItem,
  SelectTrigger as ShadcnTrigger,
} from '@/web/components/ui/select'
import { FOCUS_RING } from '@/web/components/focus-ring'
import { cn } from '@/web/lib/utils'
import { ReadOnly } from './read-only'

// shadcn's Select, in Ledgerline's look: the trigger matches the text fields, the list matches the menus.
export { Select, SelectValue } from '@/web/components/ui/select'

export function SelectTrigger({ className, disabled, ...props }: ComponentProps<typeof ShadcnTrigger>) {
  const readOnly = use(ReadOnly)

  return (
    <ShadcnTrigger
      disabled={disabled || readOnly}
      className={cn(
        'rounded-lg border-control bg-surface px-2.5 text-table focus-visible:border-primary-text aria-invalid:border-danger aria-invalid:ring-0 dark:aria-invalid:border-danger dark:aria-invalid:ring-0',
        FOCUS_RING,
        className,
      )}
      {...props}
    />
  )
}

export function SelectContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return <ShadcnContent className={cn('rounded-[12px] border border-line p-1 shadow-sheet', className)} {...props} />
}

export function SelectItem({ className, ...props }: ComponentProps<typeof ShadcnItem>) {
  return <ShadcnItem className={cn('rounded-lg text-table', className)} {...props} />
}
