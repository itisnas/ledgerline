import type { ReactNode } from 'react'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/web/components/table'
import { cn } from '@/web/lib/utils'
import { COLUMNS } from './transaction-columns'

export function TransactionsTable({ label, rows }: { label: string; rows: ReactNode }) {
  return (
    // The container Reference's query reads. Without it, the columns and a 200px description need 648px; a narrower
    // card scrolls the table sideways.
    <div className="@container">
      <Table label={label} className="min-w-162 table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map((column) => (
              <TableHead key={column.header} className={cn(column.className, column.hide)}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  )
}
