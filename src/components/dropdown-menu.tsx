import type { ComponentProps } from 'react'
import {
  DropdownMenuContent as ShadcnContent,
  DropdownMenuItem as ShadcnItem,
  DropdownMenuSeparator as ShadcnSeparator,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

/** shadcn's menu in the board's look: a bordered 12px card with 32px rows. */
export function DropdownMenuContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return <ShadcnContent className={cn('rounded-[12px] border border-line shadow-sheet ring-0', className)} {...props} />
}

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof ShadcnItem>) {
  return <ShadcnItem className={cn('min-h-8 cursor-pointer gap-2.5 rounded-[7px] px-2.5 py-0 text-table', className)} {...props} />
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof ShadcnSeparator>) {
  return <ShadcnSeparator className={cn('bg-line', className)} {...props} />
}
