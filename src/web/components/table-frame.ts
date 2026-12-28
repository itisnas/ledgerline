/** The room a paged table keeps, whatever it shows: a full page of rows, fewer, or none. */
export type TableFrame = {
  /** A full page of them. */
  rows: number
  /** In px, its border included. */
  rowHeight: number
}

const HEAD_HEIGHT = 36

/** Used with `.table-area`, which keeps it within the window. */
export const frameHeight = ({ rows, rowHeight }: TableFrame) => HEAD_HEIGHT + rows * rowHeight
