import { useSuspenseQuery } from '@tanstack/react-query'
import { plural } from '@/web/lib/format'
import { previewQuery } from '../api'
import { TableFooter } from '../table-footer'
import { PayeesTable } from './payees-table'

/** A preview's sample payees, in the real table (spec: preview mode). Its data is critical, loaded by the route. */
export function SamplePayees({ entityId }: { entityId: string }) {
  const { data: preview } = useSuspenseQuery(previewQuery(entityId))

  return (
    <section aria-label="Payees" className="card overflow-hidden text-ink-muted">
      <PayeesTable rows={preview.payees} />
      <TableFooter page={1} pages={1}>
        {`Showing ${plural(preview.payees.length, 'sample payee')}`}
      </TableFooter>
    </section>
  )
}
