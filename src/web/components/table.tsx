import type { ComponentProps, Ref } from 'react'
import {
  TableBody,
  TableCell as ShadcnCell,
  TableHead as ShadcnHead,
  TableHeader as ShadcnHeader,
  TableRow as ShadcnRow,
} from '@/web/components/ui/table'
import { cn } from '@/web/lib/utils'

export { TableBody }

interface TableProps extends ComponentProps<'table'> {
  label: string
  /** Its scroll area. */
  areaRef?: Ref<HTMLDivElement>
  /** In px, for its scroll area. Left out, it is as tall as its rows. */
  height?: number
}

/**
 * shadcn's table in the board's look (canvas `.tbl`): 36px head, 44px rows, 13px text. Its own scroll area, not
 * shadcn's, since a keyboard can scroll only what it can focus: "Balances table", a region apart from its card's.
 * Rows that don't fit the window scroll under the head.
 */
export function Table({ label, areaRef, height, className, ...props }: TableProps) {
  return (
    <div
      ref={areaRef}
      role="region"
      aria-label={`${label} table`}
      tabIndex={0}
      className="scroll-region table-area relative w-full"
      style={{ height }}
    >
      <table aria-label={label} className={cn('w-full caption-bottom text-table', className)} {...props} />
    </div>
  )
}

/** Its cells draw the rule under them (`.table-area thead th`), which stays while the rows scroll. */
export function TableHeader({ className, ...props }: ComponentProps<typeof ShadcnHeader>) {
  return <ShadcnHeader className={cn('[&_tr]:border-b-0', className)} {...props} />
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
