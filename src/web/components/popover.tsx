import type { ComponentProps } from 'react'
import { PopoverContent as ShadcnContent } from '@/web/components/ui/popover'
import { cn } from '@/web/lib/utils'

export { Popover, PopoverTrigger } from '@/web/components/ui/popover'

/**
 * shadcn's popover as the boards draw one: raised surface, line border, 12px radius, sheet shadow; scrolls when the
 * window is short.
 */
export function PopoverContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return (
    <ShadcnContent
      className={cn(
        'max-h-(--available-height) gap-0 overflow-y-auto rounded-[12px] border border-line bg-raised p-1.5 text-ink shadow-sheet ring-0',
        className,
      )}
      {...props}
    />
  )
}
