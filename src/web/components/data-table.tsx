// The only file that knows the table library: features describe tables with DataColumn, so changing the library
// changes nothing outside this file.
import {
  constructSortFn,
  createColumnHelper,
  createSortedRowModel,
  functionalUpdate,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type Column,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { compareNaturally } from '@/domain/natural-order'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { frameHeight, type TableFrame } from '@/web/components/table-frame'
import { cn, times } from '@/web/lib/utils'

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
  /** Its header is a sort button in a table its server sorts, which needs no `sortBy`. */
  sortable?: boolean
  /** Sorts high to low on its first press, e.g. the oldest or riskiest first. */
  descendingFirst?: boolean
  cell: (row: Row) => ReactNode
}

export type DataTableSort = { column: string; descending: boolean }

/** The order the server gave the rows in, and how to ask for another; undefined is the server's own. */
interface ServerSort {
  sort?: DataTableSort
  onSort: (sort?: DataTableSort) => void
}

/** Which page of the sorted rows to show, counted from 0, and how many rows a page holds. */
type DataTablePage = { index: number; size: number }

/** What tells a row from the others, whatever their order. */
type Identified = { id: string }

/** Rows that open under another, e.g. a bulk batch's payments, drawn by the same columns. */
export interface SubRows<Row> {
  /** None for a row that doesn't open. */
  of: (row: Row) => Row[]
  /** Names the button that opens them. */
  labelOf: (row: Row) => string
  /** Says how many there are, on the button that shows the rest. */
  showAll: (count: number) => string
}

/** Natural order for every column. The library's own reads a number as text too, so 1200.5 would come below 1200.25. */
const inNaturalOrder = constructSortFn({ sort: compareNaturally })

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
        enableSorting: Boolean(column.sortBy) || column.sortable === true,
        sortFn: 'natural',
        sortDescFirst: column.descendingFirst ?? false,
      }),
    ),
  )
}

const toSorting = (sort?: DataTableSort) => (sort ? [{ id: sort.column, desc: sort.descending }] : [])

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

interface BodyRowProps<Row> {
  columns: DataColumn<Row>[]
  tall: boolean
  /** Under another row, so on its tint. */
  isSubRow?: boolean
  contentOf: (column: DataColumn<Row>, index: number) => ReactNode
}

function BodyRow<Row>({ columns, tall, isSubRow = false, contentOf }: BodyRowProps<Row>) {
  return (
    // The box a cell's `.row-button` fills, so the whole row opens what it names.
    // Stock shadcn tints an open row; here the tint is its sub-rows'.
    <TableRow
      className={cn(
        'relative has-aria-expanded:bg-transparent has-aria-expanded:hover:bg-paper',
        isSubRow && 'bg-subrow hover:bg-subrow',
      )}
    >
      {columns.map((column, index) => (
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
          {contentOf(column, index)}
        </TableCell>
      ))}
    </TableRow>
  )
}

interface ExpandButtonProps {
  label: string
  expanded: boolean
  onToggle: () => void
  ref: Ref<HTMLButtonElement>
}

/** Fills the cell's own padding, so what follows it moves over by half its width. */
function ExpandButton({ label, expanded, onToggle, ref }: ExpandButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onToggle}
      className="-ms-2.5 grid h-6 w-5 shrink-0 place-items-center rounded-sm text-ink-muted -outline-offset-2 hover:text-ink"
    >
      <ChevronDown aria-hidden="true" className={cn('size-3.5', !expanded && '-rotate-90 rtl:rotate-90')} />
    </button>
  )
}

/** Which of its sub-rows a row shows: none until it opens, then the first few until it is asked for them all. */
type Shows = 'none' | 'first' | 'all'

const SUB_ROWS_SHOWN: Record<Shows, number> = { none: 0, first: 3, all: Infinity }

interface ShowAllRowProps<Row> {
  columns: DataColumn<Row>[]
  tall: boolean
  label: string
  onShowAll: () => void
}

/** Under the first few sub-rows: a button for the rest, in the flexible column, which always shows and has the room. */
function ShowAllRow<Row>({ columns, tall, label, onShowAll }: ShowAllRowProps<Row>) {
  const button = (
    <Button variant="tertiary" size="sm" className="-ms-1.25 text-table whitespace-normal" onClick={onShowAll}>
      {label}
    </Button>
  )

  return <BodyRow columns={columns} tall={tall} isSubRow contentOf={(column) => !column.width && button} />
}

interface RowGroupProps<Row> {
  row: Row
  columns: DataColumn<Row>[]
  tall: boolean
  subRows?: SubRows<Row>
  shows: Shows
  onShow: (shows: Shows) => void
}

/** A row and, once opened, the rows under it: the first few, then all of them. */
function RowGroup<Row extends Identified>({ row, columns, tall, subRows, shows, onShow }: RowGroupProps<Row>) {
  const expandButton = useRef<HTMLButtonElement>(null)

  const below = subRows?.of(row) ?? []
  if (!subRows || !below.length) {
    return <BodyRow columns={columns} tall={tall} contentOf={(column) => column.cell(row)} />
  }

  const expanded = shows !== 'none'
  const shown = below.slice(0, SUB_ROWS_SHOWN[shows])

  // The button pressed goes away, so focus moves to the one that closes what it showed.
  const showAll = () => {
    onShow('all')
    expandButton.current?.focus()
  }

  const expandable = (content: ReactNode) => (
    <span className="flex items-center">
      <ExpandButton
        ref={expandButton}
        label={subRows.labelOf(row)}
        expanded={expanded}
        onToggle={() => onShow(expanded ? 'none' : 'first')}
      />
      {content}
    </span>
  )

  return (
    <>
      <BodyRow
        columns={columns}
        tall={tall}
        contentOf={(column, index) => (index === 0 ? expandable(column.cell(row)) : column.cell(row))}
      />
      {shown.map((subRow) => (
        <BodyRow key={subRow.id} columns={columns} tall={tall} isSubRow contentOf={(column) => column.cell(subRow)} />
      ))}
      {expanded && shown.length < below.length && (
        <ShowAllRow columns={columns} tall={tall} label={subRows.showAll(below.length)} onShowAll={showAll} />
      )}
    </>
  )
}

interface PlaceholderRowsProps<Row> {
  columns: DataColumn<Row>[]
  count: number
  height: number
  /** Whether rows are on their way: each cell has a bar where its text will be. */
  loading: boolean
}

/** Rows with nothing to read, so not read out: a page's while it loads, or after its last, so it looks as full. */
function PlaceholderRows<Row>({ columns, count, height, loading }: PlaceholderRowsProps<Row>) {
  return times(count).map((index) => (
    <TableRow key={index} aria-hidden="true" className="hover:bg-transparent">
      {columns.map((column) => (
        <TableCell key={column.id} style={{ height }} className={cn('px-2.5 py-0 first:ps-2.5', column.className)}>
          {loading && <Skeleton className="h-3 w-3/4 [.text-end>&]:ms-auto" />}
        </TableCell>
      ))}
    </TableRow>
  ))
}

interface DataTableProps<Row> {
  label: string
  rows: Row[]
  columns: DataColumn<Row>[]
  /** Left out, the rows keep the order they came in. */
  initialSort?: DataTableSort
  /** Given, the rows show in the order they came, a page the server sorted. */
  serverSort?: ServerSort
  /** Below this the table scrolls sideways, so no cell is clipped. */
  minWidth: number
  /** Left out, every row shows. */
  page?: DataTablePage
  /** Given, the table keeps this size, with empty rows after the last. Left out, it is as tall as its rows. */
  frame?: TableFrame
  /** Its rows are on their way: a full frame of placeholders is in their place. */
  loading?: boolean
  /** What the rows answer, e.g. the page and filters. Once it or the order changes, the table starts from its top. */
  asked?: string
  /** Rows of 44px, whose cells hold one line or two without padding of their own, rather than 36px. */
  tall?: boolean
  subRows?: SubRows<Row>
}

/** A table of `rows`, one column per DataColumn; any column with a sort value sorts by it from its header. */
export function DataTable<Row extends Identified>({
  label,
  rows,
  columns,
  initialSort,
  serverSort,
  minWidth,
  page,
  frame,
  loading = false,
  asked,
  tall = false,
  subRows,
}: DataTableProps<Row>) {
  const sortDefs = useMemo(() => sortDefsOf(columns), [columns])

  const table = useTable({
    features,
    columns: sortDefs,
    data: rows,
    // A row stays itself, and open, when others arrive before it.
    getRowId: ({ id }) => id,
    initialState: { sorting: toSorting(initialSort) },
    ...(serverSort && {
      manualSorting: true,
      enableMultiSort: false,
      state: { sorting: toSorting(serverSort.sort) },
      onSortingChange: (change: Updater<SortingState>) => {
        const [next] = functionalUpdate(change, toSorting(serverSort.sort))
        serverSort.onSort(next && { column: next.id, descending: next.desc })
      },
    }),
  })

  // By row id, and kept here: a row goes while others load, and is as it was if it comes back.
  const [opened, setOpened] = useState<Partial<Record<string, Shows>>>({})
  const area = useRef<HTMLDivElement>(null)
  const order = JSON.stringify(table.state.sorting)

  useLayoutEffect(() => {
    if (area.current) area.current.scrollTop = 0
  }, [asked, order])

  const sorted = loading ? [] : table.getRowModel().rows
  const shown = page ? sorted.slice(page.index * page.size, (page.index + 1) * page.size) : sorted

  return (
    // The container its columns' queries read: the card's width, whatever the window and the shell around it.
    <div aria-busy={loading || undefined} className="@container">
      <Table
        label={label}
        areaRef={area}
        height={frame && frameHeight(frame)}
        className="table-fixed"
        style={{ minWidth }}
      >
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
            <RowGroup
              key={row.id}
              row={row.original}
              columns={columns}
              tall={tall}
              subRows={subRows}
              shows={opened[row.id] ?? 'none'}
              onShow={(shows) => setOpened((others) => ({ ...others, [row.id]: shows }))}
            />
          ))}
          {frame && (
            <PlaceholderRows
              columns={columns}
              count={frame.rows - shown.length}
              height={frame.rowHeight}
              loading={loading}
            />
          )}
        </TableBody>
      </Table>
    </div>
  )
}
