import type { ComponentProps } from 'react'
import {
  Table as ShadcnTable,
  TableBody,
  TableCell as ShadcnCell,
  TableHead as ShadcnHead,
  TableHeader,
  TableRow as ShadcnRow,
} from '@/web/components/ui/table'
import { cn } from '@/web/lib/utils'

export { TableBody, TableHeader }

/** shadcn's table in the board's look (canvas `.tbl`): 36px head, 44px rows, 13px text. */
export function Table({ className, ...props }: ComponentProps<typeof ShadcnTable>) {
  return <ShadcnTable className={cn('text-table', className)} {...props} />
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
