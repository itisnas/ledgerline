// The only file that knows the table library: the table's other parts read what useSortedRows answers, so changing the
// library changes nothing outside this file.
import {
  constructSortFn,
  createColumnHelper,
  createSortedRowModel,
  functionalUpdate,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import { useMemo } from 'react'
import { compareNaturally } from '@/domain/natural-order'
import type { DataColumn, DataTableSort, Identified, ServerSort } from './data-table-types'

/** Natural order for every column. The library's own reads a number as text too, so 1200.5 would come below 1200.25. */
const inNaturalOrder = constructSortFn({ sort: compareNaturally })

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { natural: inNaturalOrder },
})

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

/** What a table its server sorts needs on top: the rows keep their order, and a press on a header asks for another. */
function serverSortOptions({ sort, onSort }: ServerSort) {
  const sorting = toSorting(sort)

  return {
    manualSorting: true,
    enableMultiSort: false,
    state: { sorting },
    onSortingChange: (change: Updater<SortingState>) => {
      const [next] = functionalUpdate(change, sorting)
      onSort(next && { column: next.id, descending: next.desc })
    },
  }
}

interface SortedRowsOptions<Row> {
  rows: Row[]
  columns: DataColumn<Row>[]
  initialSort?: DataTableSort
  serverSort?: ServerSort
}

/** The rows in the order they show, how each column is sorted, and `order`, which changes whenever the sorting does. */
export function useSortedRows<Row extends Identified>({
  rows,
  columns,
  initialSort,
  serverSort,
}: SortedRowsOptions<Row>) {
  const sortDefs = useMemo(() => sortDefsOf(columns), [columns])

  const table = useTable({
    features,
    columns: sortDefs,
    data: rows,
    // A row stays itself, and open, when others arrive before it.
    getRowId: ({ id }) => id,
    initialState: { sorting: toSorting(initialSort) },
    ...(serverSort && serverSortOptions(serverSort)),
  })

  // The library's columns are made from `columns`, one each and in order.
  const headings = table.getAllLeafColumns().map((sort, index) => ({
    column: columns[index],
    sorted: sort.getIsSorted(),
    onSort: sort.getCanSort() ? sort.getToggleSortingHandler() : undefined,
  }))

  return {
    headings,
    sortedRows: table.getRowModel().rows.map((row) => row.original),
    order: JSON.stringify(table.state.sorting),
  }
}
