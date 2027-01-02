import type { ReactNode } from 'react'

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
export interface ServerSort {
  sort?: DataTableSort
  onSort: (sort?: DataTableSort) => void
}

/** What tells a row from the others, whatever their order. */
export type Identified = { id: string }

/** Rows that open under another, e.g. a bulk batch's payments, drawn by the same columns. */
export interface SubRows<Row> {
  /** None for a row that doesn't open. */
  of: (row: Row) => Row[]
  /** Names the button that opens them. */
  labelOf: (row: Row) => string
  /** Says how many there are, on the button that shows the rest. */
  showAll: (count: number) => string
}
