import type { AuditEntry } from '@/contract'

/** A value as CSV holds it: quoted, with its quote marks doubled, when it has a comma, quote mark or line break. */
const cell = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)

const HEADER = ['When', 'Who', 'Action', 'Application', 'Detail']

/** The entries as a spreadsheet opens them (RFC 4180), each time in full so it sorts and converts cleanly. */
export function auditCsv(entries: AuditEntry[]) {
  const rows = entries.map(({ at, by, action, entityName, detail }) => [at, by, action, entityName, detail])

  return [HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
}

/** Saves the entries as a CSV file, the browser's own download. */
export function downloadCsv(entries: AuditEntry[]) {
  const url = URL.createObjectURL(new Blob([auditCsv(entries)], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: 'ledgerline-audit-log.csv' })
  link.click()
  URL.revokeObjectURL(url)
}
