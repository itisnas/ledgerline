import type { ComponentProps } from 'react'
import {
  ComboboxContent as ShadcnContent,
  ComboboxEmpty as ShadcnEmpty,
  ComboboxInput as ShadcnInput,
  ComboboxItem as ShadcnItem,
} from '@/web/components/ui/combobox'
import { cn } from '@/web/lib/utils'

// shadcn's Combobox, in Ledgerline's look: the box matches the text fields, the list matches the menus.
export { Combobox, ComboboxList } from '@/web/components/ui/combobox'
export { InputGroupAddon as ComboboxAddon } from '@/web/components/ui/input-group'

export function ComboboxInput({ className, ...props }: ComponentProps<typeof ShadcnInput>) {
  return (
    <ShadcnInput
      className={cn(
        'h-8 w-full rounded-lg border-control bg-surface text-table has-aria-invalid:border-danger [&_input]:text-table',
        // The board's focus ring on the box, as the input inside it is what takes focus.
        'has-[input:focus-visible]:ring-0 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary-text has-[input:focus-visible]:outline-solid',
        className,
      )}
      {...props}
    />
  )
}

export function ComboboxContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return (
    <ShadcnContent
      className={cn('rounded-card border border-line bg-raised p-1.5 shadow-sheet ring-0', className)}
      {...props}
    />
  )
}

export function ComboboxItem({ className, ...props }: ComponentProps<typeof ShadcnItem>) {
  return (
    <ShadcnItem
      className={cn(
        'min-h-13 gap-2.5 rounded-control px-2.5 text-table text-ink data-highlighted:bg-paper data-highlighted:text-ink',
        className,
      )}
      {...props}
    />
  )
}

export function ComboboxEmpty({ className, ...props }: ComponentProps<typeof ShadcnEmpty>) {
  return (
    <ShadcnEmpty
      className={cn('justify-start px-2.5 py-2 text-start text-table text-ink-muted', className)}
      {...props}
    />
  )
}
