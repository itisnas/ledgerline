// The only file that knows the table library: features describe tables with DataColumn, so changing the library
// changes nothing outside this file.
import {
  constructSortFn,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type Column,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { cn } from '@/web/lib/utils'

export type DataColumn<Row> = {
  id: string
  header: string
  /** Read by screen readers only, e.g. a column of row actions. */
  headerHidden?: boolean
  /** In px. Left out on the one column that takes the width the others leave. */
  width?: number
  /**
   * Classes for the column's header and cells, read against the table's own width: a container query
   * (`@max-[1240px]:hidden`) hides the column when the card is too narrow for it, so the rest show whole.
   */
  className?: string
  /** Given, the column sorts by this value and its header becomes a sort button. */
  sortBy?: (row: Row) => string | number
  /** Sorts high to low on its first press, e.g. the oldest or riskiest first. */
  descendingFirst?: boolean
  cell: (row: Row) => ReactNode
}

export type DataTableSort = { column: string; descending: boolean }

/** Which page of the sorted rows to show, counted from 0, and how many rows a page holds. */
type DataTablePage = { index: number; size: number }

/** Runs of digits compared as numbers, and case ignored: "PAY-9" comes before "pay-10". */
const naturalText = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' })

/**
 * Natural order for every column: numbers by value, anything else as text. The library's own reads a number as text too,
 * so 1200.5 would come below 1200.25.
 */
const inNaturalOrder = constructSortFn({
  sort: (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : naturalText.compare(String(a), String(b))),
})

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { natural: inNaturalOrder },
})

type SortColumn<Row extends object> = Column<typeof features, Row, unknown>

/** What the library needs of a column: only how to sort it. Headers and cells are drawn from DataColumn itself. */
function sortDefsOf<Row extends object>(columns: DataColumn<Row>[]) {
  const helper = createColumnHelper<typeof features, Row>()

  return helper.columns(
    columns.map((column) =>
      helper.accessor(column.sortBy ?? (() => ''), {
        id: column.id,
        enableSorting: Boolean(column.sortBy),
        sortFn: 'natural',
        sortDescFirst: column.descendingFirst ?? false,
      }),
    ),
  )
}

const ARIA_SORT: Record<'asc' | 'desc', 'ascending' | 'descending'> = { asc: 'ascending', desc: 'descending' }

const SORT_ICON = { asc: ArrowUp, desc: ArrowDown }

function HeaderText<Row>({ column }: { column: DataColumn<Row> }) {
  if (column.headerHidden) return <span className="sr-only">{column.header}</span>

  return column.header
}

function HeadCell<Row extends object>({ column, sort }: { column: DataColumn<Row>; sort: SortColumn<Row> }) {
  const sorted = sort.getIsSorted()
  const Icon = sorted ? SORT_ICON[sorted] : ChevronsUpDown

  return (
    <TableHead
      style={{ width: column.width }}
      className={cn('px-2.5 first:ps-2.5', column.className)}
      aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
    >
      {sort.getCanSort() ? (
        <button
          type="button"
          onClick={sort.getToggleSortingHandler()}
          className={cn('sort-button', sorted && 'text-ink')}
        >
          {column.header}
          <Icon aria-hidden="true" className={cn('size-3', !sorted && 'opacity-45')} />
        </button>
      ) : (
        <HeaderText column={column} />
      )}
    </TableHead>
  )
}

interface DataTableProps<Row> {
  label: string
  rows: Row[]
  columns: DataColumn<Row>[]
  /** Left out, the rows keep the order they came in. */
  initialSort?: DataTableSort
  /** Below this the table scrolls sideways, so no cell is clipped. */
  minWidth: number
  /** Left out, every row shows. */
  page?: DataTablePage
  /** Rows of 44px, whose cells hold one line or two without padding of their own, rather than 36px. */
  tall?: boolean
}

/** A table of `rows`, one column per DataColumn; any column with a sort value sorts by it from its header. */
export function DataTable<Row extends object>({
  label,
  rows,
  columns,
  initialSort,
  minWidth,
  page,
  tall = false,
}: DataTableProps<Row>) {
  const sortDefs = useMemo(() => sortDefsOf(columns), [columns])

  const table = useTable({
    features,
    columns: sortDefs,
    data: rows,
    initialState: { sorting: initialSort ? [{ id: initialSort.column, desc: initialSort.descending }] : [] },
  })

  const sorted = table.getRowModel().rows
  const shown = page ? sorted.slice(page.index * page.size, (page.index + 1) * page.size) : sorted

  return (
    // The container its columns' queries read: the card's width, whatever the window and the shell around it.
    <div className="@container">
      <Table label={label} className="table-fixed" style={{ minWidth }}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {/* The library's columns are made from `columns`, one each and in order. */}
            {table.getAllLeafColumns().map((sort, index) => (
              <HeadCell key={sort.id} column={columns[index]} sort={sort} />
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((row) => (
            // The box a cell's `.row-button` fills, so the whole row opens what it names.
            <TableRow key={row.id} className="relative">
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  // The flexible column may wrap onto two lines; a fixed one stays one line high unless its cell wraps and pads.
                  // A tall row has room for two lines in either.
                  className={cn(
                    'overflow-hidden px-2.5 py-0 first:ps-2.5',
                    tall ? 'h-11' : 'h-9',
                    !column.width && !tall && 'py-2',
                    column.className,
                  )}
                >
                  {column.cell(row.original)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
