import type { ComponentProps } from 'react'
import {
  AlertDialogContent as ShadcnContent,
  AlertDialogDescription as ShadcnDescription,
  AlertDialogTitle as ShadcnTitle,
} from '@/web/components/ui/alert-dialog'
import { cn } from '@/web/lib/utils'

export { AlertDialog } from '@/web/components/ui/alert-dialog'

/** shadcn's alert dialog as the canvas's raised 440px pop-up. */
export function AlertDialogContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return (
    <ShadcnContent
      className={cn(
        'flex flex-col gap-3 rounded-[12px] border border-line bg-raised p-5 text-ink shadow-sheet ring-0 data-[size=default]:max-w-110 data-[size=default]:sm:max-w-110',
        className,
      )}
      {...props}
    />
  )
}

export function AlertDialogTitle({ className, ...props }: ComponentProps<typeof ShadcnTitle>) {
  return <ShadcnTitle className={cn('font-sans text-section font-semibold', className)} {...props} />
}

export function AlertDialogDescription({ className, ...props }: ComponentProps<typeof ShadcnDescription>) {
  return <ShadcnDescription className={cn('text-table text-pretty text-ink-muted', className)} {...props} />
}
