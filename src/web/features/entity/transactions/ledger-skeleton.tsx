import type { TransactionsAsked } from '@/contract'
import { PagedTableSkeleton } from '@/web/components/skeletons'
import { TableFooterSkeleton } from '../table-footer'
import { hasRunningBalance } from './ledger-rows'
import { LedgerTable } from './ledger-table'

/** A page of the ledger while it loads: its own headings, a full page of placeholders, then the footer. */
export function LedgerSkeleton({ asked }: { asked: TransactionsAsked }) {
  return (
    <PagedTableSkeleton>
      <LedgerTable rows={[]} withBalance={hasRunningBalance(asked)} loading />
      <TableFooterSkeleton />
    </PagedTableSkeleton>
  )
}
