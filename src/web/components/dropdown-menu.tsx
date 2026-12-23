import type { ComponentProps } from 'react'
import {
  DropdownMenuCheckboxItem as ShadcnCheckboxItem,
  DropdownMenuContent as ShadcnContent,
  DropdownMenuItem as ShadcnItem,
  DropdownMenuLabel as ShadcnLabel,
  DropdownMenuRadioItem as ShadcnRadioItem,
  DropdownMenuSeparator as ShadcnSeparator,
} from '@/web/components/ui/dropdown-menu'
import { cn } from '@/web/lib/utils'

export {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from '@/web/components/ui/dropdown-menu'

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

/** One of a group's choices, with room for shadcn's tick on the right. */
export function DropdownMenuRadioItem({ className, ...props }: ComponentProps<typeof ShadcnRadioItem>) {
  return <ShadcnRadioItem className={cn(ROW, 'pr-8', className)} {...props} />
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof ShadcnSeparator>) {
  return <ShadcnSeparator className={cn('bg-line', className)} {...props} />
}

/**
 * A group's name, in the board's small muted label. The size repeats `.menu-label`'s, since shadcn's text-xs would beat
 * it.
 */
export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof ShadcnLabel>) {
  return <ShadcnLabel className={cn('menu-label px-2.5 pt-2 pb-1 text-[11.5px]', className)} {...props} />
}

/** One choice drawn as a segment of the board's segmented control (`.seg`), still a menu item so the menu's arrow keys
 * reach it. The chosen one is raised; shadcn's tick is hidden, since the raised look says it. Focus is a ring, not the
 * menu's highlight, so a focused segment never looks chosen. Its height and padding are set again here because
 * shadcn's own utilities would beat a component class. */
export function DropdownMenuSegment({ className, ...props }: ComponentProps<typeof ShadcnRadioItem>) {
  return (
    <ShadcnRadioItem
      className={cn(
        'seg-option h-full min-h-0 cursor-pointer justify-center rounded-[7px] px-2.5 py-0 text-[12.5px] focus:bg-transparent focus:text-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-primary-text data-checked:focus:bg-surface [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden',
        className,
      )}
      {...props}
    />
  )
}
