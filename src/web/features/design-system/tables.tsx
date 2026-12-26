import type { Currency } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { Money } from '@/web/components/money'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/web/components/table'
import type { Status } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

type DemoPayment = { id: string; payee: string; status: Status; amount: number; currency: Currency }

const PAYMENTS: DemoPayment[] = [
  { id: 'PAY-10480', payee: 'Bluefin Software Inc', status: 'Awaiting approval', amount: 475000, currency: 'USD' },
  { id: 'PAY-10481', payee: 'Corvo Logistics GmbH', status: 'Processing', amount: 210000, currency: 'EUR' },
  { id: 'PAY-10473', payee: 'Northwind Traders Ltd', status: 'Completed', amount: 1250000, currency: 'GBP' },
]

/** The plain table. Its second row's hover is forced with a data attribute (see index.css). */
function PlainTable() {
  return (
    <div className={cn(CARD, 'overflow-hidden')}>
      <Table label="Plain" className="min-w-160 table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-24">Row</TableHead>
            <TableHead>Payee</TableHead>
            <TableHead className="w-44">Status</TableHead>
            <TableHead className="w-40 text-end">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PAYMENTS.slice(0, 2).map(({ id, payee, status, amount, currency }, index) => (
            <TableRow key={id} data-demo-hover={index === 1 ? '' : undefined}>
              <TableCell className="text-ink-muted">{index === 1 ? 'Hover' : 'Default'}</TableCell>
              <TableCell>{payee}</TableCell>
              <TableCell>
                <StatusBadge status={status} />
              </TableCell>
              <TableCell className="text-end">
                <Money amount={amount} currency={currency} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

const COLUMNS: DataColumn<DemoPayment>[] = [
  {
    id: 'id',
    header: 'ID',
    width: 120,
    sortBy: (payment) => payment.id,
    cell: (payment) => <span className="font-mono">{payment.id}</span>,
  },
  {
    id: 'payee',
    header: 'Payee',
    sortBy: (payment) => payment.payee,
    cell: (payment) => payment.payee,
  },
  {
    id: 'status',
    header: 'Status',
    width: 180,
    cell: (payment) => <StatusBadge status={payment.status} />,
  },
]

export function TableSection() {
  return (
    <Section
      n="09"
      title="Tables"
      note="13px text, hairlines, amounts at the end edge. Must-show columns get a fixed width; one column flexes."
    >
      <div className="flex flex-col gap-2">
        <span className={LABEL}>Table · 44px rows</span>
        <PlainTable />
      </div>
      <div className="flex flex-col gap-2">
        <span className={LABEL}>
          Data table · 36px rows. A sortable header is a button: a faint icon until sorted, then the column’s arrow.
        </span>
        <div className={cn(CARD, 'overflow-hidden')}>
          <DataTable
            label="Sortable"
            rows={PAYMENTS}
            columns={COLUMNS}
            initialSort={{ column: 'payee', descending: false }}
            minWidth={560}
          />
        </div>
      </div>
    </Section>
  )
}
