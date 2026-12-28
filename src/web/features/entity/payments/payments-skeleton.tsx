import type { DataTableSort } from '@/web/components/data-table'
import { PagedTableSkeleton } from '@/web/components/skeletons'
import { TableFooterSkeleton } from '../table-footer'
import { PaymentsTable } from './payments-table'

/** A page of payments while it loads: its own headings, a full page of placeholders, then the footer. */
export function PaymentsSkeleton({ sort }: { sort?: DataTableSort }) {
  return (
    <PagedTableSkeleton>
      <PaymentsTable label="Payments" rows={[]} sort={sort} onSort={() => {}} loading />
      <TableFooterSkeleton />
    </PagedTableSkeleton>
  )
}
