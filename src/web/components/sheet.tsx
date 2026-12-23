import type { ComponentProps } from 'react'
import { SheetContent as ShadcnContent, SheetTitle as ShadcnTitle } from '@/web/components/ui/sheet'
import { cn } from '@/web/lib/utils'

export { Sheet, SheetClose, SheetTrigger } from '@/web/components/ui/sheet'

/** shadcn's sheet as a raised panel; its close button sits plain in the corner. Set the width with data-[side=…]:w-…. */
export function SheetContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return (
    <ShadcnContent
      className={cn(
        'border-line bg-raised text-table text-ink shadow-sheet data-[side=right]:sm:max-w-full *:data-[slot=sheet-close]:right-5 *:data-[slot=sheet-close]:bg-transparent',
        className,
      )}
      {...props}
    />
  )
}

export function SheetTitle({ className, ...props }: ComponentProps<typeof ShadcnTitle>) {
  return <ShadcnTitle className={cn('font-sans text-card-title font-semibold text-ink', className)} {...props} />
}
