import { PagedTableSkeleton } from '@/web/components/skeletons'
import { TableFooterSkeleton } from '../table-footer'
import { PayeesTable } from './payees-table'

/** A page of payees while it loads: its own headings, a full page of placeholders, then the footer. */
export function PayeesSkeleton() {
  return (
    <PagedTableSkeleton>
      <PayeesTable rows={[]} loading />
      <TableFooterSkeleton />
    </PagedTableSkeleton>
  )
}
