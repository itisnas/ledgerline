import type { ComponentProps } from 'react'
import { DialogContent as ShadcnContent, DialogTitle as ShadcnTitle } from '@/web/components/ui/dialog'
import { cn } from '@/web/lib/utils'

export { Dialog, DialogClose, DialogTrigger } from '@/web/components/ui/dialog'

/**
 * shadcn's dialog as the canvas's raised 560px pop-up (`.pop.dlg`): a header, a scrolling body and a footer. Never taller
 * than the window, so at 200% zoom its buttons can still be scrolled to.
 */
export function DialogContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return (
    <ShadcnContent
      className={cn(
        'flex max-h-[min(820px,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden rounded-card border border-line bg-raised p-0 text-table text-ink shadow-sheet ring-0 sm:max-w-140 *:data-[slot=dialog-close]:top-3 *:data-[slot=dialog-close]:right-4 *:data-[slot=dialog-close]:bg-transparent',
        className,
      )}
      {...props}
    />
  )
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof ShadcnTitle>) {
  return <ShadcnTitle className={cn('font-sans text-section font-semibold text-ink', className)} {...props} />
}
