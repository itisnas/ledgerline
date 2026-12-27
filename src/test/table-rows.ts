import { within } from '@testing-library/react'

/** The columns a cell takes. */
const spanOf = (cell: HTMLElement) => (cell instanceof HTMLTableCellElement ? cell.colSpan : 1)

/** A row's cells, its own heading first if it has one, each at its column. */
function cellsOf(row: HTMLElement) {
  let column = 0

  return [...within(row).queryAllByRole('rowheader'), ...within(row).queryAllByRole('cell')].map((cell) => {
    const start = column
    column += spanOf(cell)

    return { text: cell.textContent, start, end: column }
  })
}

/**
 * A table's rows, below its headings, each as its cells' text by column heading: `row.Action`. A test then says which
 * column it means, and moving a column changes no test. A cell across several columns reads under the first of them.
 */
export function tableRows(table: HTMLElement) {
  const headings = within(table)
    .getAllByRole('columnheader')
    .map((heading) => heading.textContent)

  return within(table)
    .getAllByRole('row')
    .map(cellsOf)
    .filter((cells) => cells.length > 0)
    .map((cells) => {
      const columns = cells[cells.length - 1].end
      if (columns !== headings.length) throw new Error(`${columns} columns under ${headings.length} headings`)

      return Object.fromEntries(cells.map(({ text, start }) => [headings[start], text]))
    })
}
