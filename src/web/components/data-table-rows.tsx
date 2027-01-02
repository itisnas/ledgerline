import { ChevronDown } from 'lucide-react'
import { useRef, type ReactNode, type Ref } from 'react'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/skeleton'
import { TableCell, TableRow } from '@/web/components/table'
import { cn, times } from '@/web/lib/utils'
import type { DataColumn, Identified, SubRows } from './data-table-types'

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
      // Above its row's own link, which covers the row.
      className="relative z-1 -ms-2.5 grid h-6 w-5 shrink-0 place-items-center rounded-sm text-ink-muted -outline-offset-2 hover:text-ink"
    >
      <ChevronDown aria-hidden="true" className={cn('size-3.5', !expanded && '-rotate-90 rtl:rotate-90')} />
    </button>
  )
}

/** Which of its sub-rows a row shows: none until it opens, then the first few until it is asked for them all. */
export type Shows = 'none' | 'first' | 'all'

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
export function RowGroup<Row extends Identified>({ row, columns, tall, subRows, shows, onShow }: RowGroupProps<Row>) {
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
export function PlaceholderRows<Row>({ columns, count, height, loading }: PlaceholderRowsProps<Row>) {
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
