import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { TableHead } from '@/web/components/table'
import { cn } from '@/web/lib/utils'
import type { DataColumn } from './data-table-types'

const ARIA_SORT: Record<'asc' | 'desc', 'ascending' | 'descending'> = { asc: 'ascending', desc: 'descending' }

const SORT_ICON = { asc: ArrowUp, desc: ArrowDown }

function HeaderText<Row>({ column }: { column: DataColumn<Row> }) {
  if (column.headerHidden) return <span className="sr-only">{column.header}</span>

  return column.header
}

interface HeadCellProps<Row> {
  column: DataColumn<Row>
  sorted: false | 'asc' | 'desc'
  /** Sorts by this column, or turns its order round. Left out on a column that doesn't sort. */
  onSort?: (event: unknown) => void
}

/** A column's header: a button that sorts by it or, where it doesn't sort, its name. */
export function HeadCell<Row>({ column, sorted, onSort }: HeadCellProps<Row>) {
  const Icon = sorted ? SORT_ICON[sorted] : ChevronsUpDown

  return (
    <TableHead
      style={{ width: column.width }}
      className={cn('px-2.5 first:ps-2.5', column.className)}
      aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
    >
      {onSort ? (
        <button type="button" onClick={onSort} className={cn('sort-button', sorted && 'text-ink')}>
          {column.header}
          <Icon aria-hidden="true" className={cn('size-3', !sorted && 'opacity-45')} />
        </button>
      ) : (
        <HeaderText column={column} />
      )}
    </TableHead>
  )
}
