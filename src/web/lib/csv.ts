/** A value as CSV holds it: quoted, with its quote marks doubled, when it has a comma, quote mark or line break. */
const cell = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)

/** Rows as a spreadsheet opens them (RFC 4180), the header first. */
export const csvOf = (rows: string[][]) => rows.map((row) => row.map(cell).join(',')).join('\r\n')

/** Saves the text as a CSV file, the browser's own download. */
export function downloadCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  URL.revokeObjectURL(url)
}
