import { PageHeader } from '@/web/components/page-header'
import { Skeleton } from '@/web/components/skeleton'
import { LoadingRegion } from '@/web/components/skeletons'

/** The page's frame while the entity loads: until then nobody knows whether it has payments, or how many. */
export function PaymentsLoading() {
  return (
    <LoadingRegion what="payments">
      <PageHeader title="Payments" />
      <Skeleton className="h-9 w-full" />
    </LoadingRegion>
  )
}
