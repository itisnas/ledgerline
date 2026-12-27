import { within } from '@testing-library/react'

/**
 * A table's rows, below its headings, each as its cells' text by column heading: `row.Action`. A test then says which
 * column it means, and moving a column changes no test. A row's own heading, if it has one, comes first.
 */
export function tableRows(table: HTMLElement) {
  const headings = within(table)
    .getAllByRole('columnheader')
    .map((heading) => heading.textContent)

  return within(table)
    .getAllByRole('row')
    .map((row) => [...within(row).queryAllByRole('rowheader'), ...within(row).queryAllByRole('cell')])
    .filter((cells) => cells.length > 0)
    .map((cells) => {
      if (cells.length !== headings.length) throw new Error(`${cells.length} cells under ${headings.length} headings`)

      return Object.fromEntries(cells.map((cell, i) => [headings[i], cell.textContent]))
    })
}
