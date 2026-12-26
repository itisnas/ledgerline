import { LoadingRegion } from '@/web/components/skeletons'
import { PageHeader } from '@/web/components/page-header'
import { Skeleton } from '@/web/components/skeleton'

/** The page's frame while its critical data loads: a filtered link's ledger has no size to draw until it's here. */
export function TransactionsLoading() {
  return (
    <LoadingRegion what="transactions">
      <PageHeader title="Transactions" />
      <Skeleton className="h-8 w-full" />
    </LoadingRegion>
  )
}
