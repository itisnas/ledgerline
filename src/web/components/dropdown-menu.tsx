import type { ComponentProps } from 'react'
import {
  DropdownMenuCheckboxItem as ShadcnCheckboxItem,
  DropdownMenuContent as ShadcnContent,
  DropdownMenuItem as ShadcnItem,
  DropdownMenuSeparator as ShadcnSeparator,
} from '@/web/components/ui/dropdown-menu'
import { cn } from '@/web/lib/utils'

export { DropdownMenu, DropdownMenuTrigger } from '@/web/components/ui/dropdown-menu'

/** shadcn's menu in the board's look: a bordered 12px card with 32px rows. */
export function DropdownMenuContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return <ShadcnContent className={cn('rounded-[12px] border border-line shadow-sheet ring-0', className)} {...props} />
}

/** The board's 32px menu row. */
const ROW = 'min-h-8 cursor-pointer gap-2.5 rounded-[7px] py-0 pl-2.5 text-table'

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof ShadcnItem>) {
  return <ShadcnItem className={cn(ROW, 'pr-2.5', className)} {...props} />
}

/** A choice that stays open for the next one: the item's look, with room for shadcn's tick on the right. */
export function DropdownMenuCheckboxItem({ className, ...props }: ComponentProps<typeof ShadcnCheckboxItem>) {
  return <ShadcnCheckboxItem className={cn(ROW, 'pr-8', className)} {...props} />
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof ShadcnSeparator>) {
  return <ShadcnSeparator className={cn('bg-line', className)} {...props} />
}
