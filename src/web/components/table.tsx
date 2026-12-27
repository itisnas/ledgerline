import type { ComponentProps } from 'react'
import {
  TableBody,
  TableCell as ShadcnCell,
  TableHead as ShadcnHead,
  TableHeader,
  TableRow as ShadcnRow,
} from '@/web/components/ui/table'
import { cn } from '@/web/lib/utils'

export { TableBody, TableHeader }

interface TableProps extends ComponentProps<'table'> {
  label: string
}

/**
 * shadcn's table in the board's look (canvas `.tbl`): 36px head, 44px rows, 13px text. Its own scroll area, not
 * shadcn's, since a keyboard can scroll only what it can focus: "Balances table", a region apart from its card's.
 */
export function Table({ label, className, ...props }: TableProps) {
  return (
    <div role="region" aria-label={`${label} table`} tabIndex={0} className="scroll-region relative w-full">
      <table aria-label={label} className={cn('w-full caption-bottom text-table', className)} {...props} />
    </div>
  )
}

export function TableRow({ className, ...props }: ComponentProps<typeof ShadcnRow>) {
  return <ShadcnRow className={cn('border-line hover:bg-paper', className)} {...props} />
}

export function TableHead({ className, ...props }: ComponentProps<typeof ShadcnHead>) {
  return (
    <ShadcnHead className={cn('h-9 px-3 text-caption font-medium text-ink-muted first:ps-4', className)} {...props} />
  )
}

export function TableCell({ className, ...props }: ComponentProps<typeof ShadcnCell>) {
  return <ShadcnCell className={cn('h-11 px-3 first:ps-4', className)} {...props} />
}
