import type { ComponentProps } from 'react'
import { FOCUS_RING } from '@/components/focus-ring'
import { Textarea as ShadcnTextarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

/** shadcn's Textarea as the boards draw one: the text field's border and type, at least 84px tall. */
export function Textarea({ className, ...props }: ComponentProps<typeof ShadcnTextarea>) {
  return (
    <ShadcnTextarea
      className={cn(
        'min-h-[84px] rounded-lg border-control bg-surface px-2.5 py-2 text-table leading-5 text-ink placeholder:text-ink-muted focus-visible:border-primary-text aria-invalid:border-danger aria-invalid:ring-0 dark:aria-invalid:border-danger dark:aria-invalid:ring-0 md:text-table',
        FOCUS_RING,
        className,
      )}
      {...props}
    />
  )
}
