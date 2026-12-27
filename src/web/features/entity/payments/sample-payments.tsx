import { useSuspenseQuery } from '@tanstack/react-query'
import { plural } from '@/web/lib/format'
import { previewQuery } from '../api'
import { TableFooter } from '../table-footer'
import { PaymentsTable } from './payments-table'

/** A preview's sample payments, in the real table (spec: preview mode). Its data is critical, loaded by the route. */
export function SamplePayments({ entityId }: { entityId: string }) {
  const { data: preview } = useSuspenseQuery(previewQuery(entityId))

  return (
    <section aria-label="Payments" className="card overflow-hidden">
      <PaymentsTable label="Payments" rows={preview.payments} />
      <TableFooter page={1} pages={1}>
        {`Showing ${plural(preview.payments.length, 'sample payment')}`}
      </TableFooter>
    </section>
  )
}
