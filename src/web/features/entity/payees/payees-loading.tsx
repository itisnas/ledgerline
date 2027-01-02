import { Plus } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { ControlsSkeleton, LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { PayeesSkeleton } from './payees-skeleton'

/** The page while the entity loads: its caption, action and table hold their places from the start. */
export function PayeesLoading() {
  return (
    <LoadingRegion what="payees">
      <PageHeader
        title="Payees"
        subtitle={<SkeletonLine className="w-36" />}
        actions={
          <ControlsSkeleton>
            <Button>
              <Plus aria-hidden="true" className="size-4" />
              Add payee
            </Button>
          </ControlsSkeleton>
        }
      />
      <div className="card overflow-hidden">
        <PayeesSkeleton />
      </div>
    </LoadingRegion>
  )
}
