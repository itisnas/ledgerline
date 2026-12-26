import { useSuspenseQuery } from '@tanstack/react-query'
import { plural } from '@/web/lib/format'
import { previewQuery } from '../api'
import { LedgerFooter } from './ledger-footer'
import { LedgerTable } from './ledger-table'

/** A preview's sample lines, in the real table (spec: preview mode). Its data is critical, loaded by the route. */
export function SampleLedger({ entityId }: { entityId: string }) {
  const { data: preview } = useSuspenseQuery(previewQuery(entityId))

  return (
    <section aria-label="Transactions" className="card overflow-hidden">
      <LedgerTable rows={preview.transactions} />
      <LedgerFooter page={1} pages={1}>
        {`Showing ${plural(preview.transactions.length, 'sample transaction')}`}
      </LedgerFooter>
    </section>
  )
}
