import type { ComponentProps } from 'react'
import { Progress as ShadcnProgress } from '@/web/components/ui/progress'
import { cn } from '@/web/lib/utils'

/** shadcn's Progress as the boards draw it: a 4px track with a primary bar. */
export function Progress({ className, ...props }: ComponentProps<typeof ShadcnProgress>) {
  return (
    <ShadcnProgress
      className={cn(
        '*:data-[slot=progress-track]:h-1 *:data-[slot=progress-track]:bg-neutral-bg **:data-[slot=progress-indicator]:bg-primary-text',
        className,
      )}
      {...props}
    />
  )
}
