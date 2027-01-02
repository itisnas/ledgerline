import { useLayoutEffect, useRef, useState } from 'react'
import { Table, TableBody, TableHeader, TableRow } from '@/web/components/table'
import { frameHeight, type TableFrame } from '@/web/components/table-frame'
import { HeadCell } from './data-table-heading'
import { PlaceholderRows, RowGroup, type Shows } from './data-table-rows'
import { useSortedRows } from './data-table-sorting'
import type { DataColumn, DataTableSort, Identified, ServerSort, SubRows } from './data-table-types'

export type { DataColumn, DataTableSort, SubRows } from './data-table-types'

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
  frame,
  loading = false,
  asked,
  tall = false,
  subRows,
}: DataTableProps<Row>) {
  const { headings, sortedRows, order } = useSortedRows({ rows, columns, initialSort, serverSort })

  // By row id, and kept here: a row goes while others load, and is as it was if it comes back.
  const [opened, setOpened] = useState<Record<string, Shows | undefined>>({})
  const area = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (area.current) area.current.scrollTop = 0
  }, [asked, order])

  const shown = loading ? [] : sortedRows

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
            {headings.map((heading) => (
              <HeadCell key={heading.column.id} {...heading} />
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((row) => (
            <RowGroup
              key={row.id}
              row={row}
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
