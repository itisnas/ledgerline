import { useLocation } from '@tanstack/react-router'
import { Download, Plus } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { ControlsSkeleton, LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { PayeeFilters } from './payee-filters'
import { PayeesSearch } from './payees-search'
import { PayeesSkeleton } from './payees-skeleton'

/** The page while the entity loads: its caption, actions, filters and table hold their places from the start. */
export function PayeesLoading() {
  const search = PayeesSearch.parse(useLocation({ select: (location) => location.search }))

  return (
    <LoadingRegion what="payees">
      <PageHeader
        title="Payees"
        subtitle={<SkeletonLine className="w-36" />}
        actions={
          <ControlsSkeleton>
            <div className="flex items-center gap-2">
              <Button variant="secondary">
                <Download aria-hidden="true" className="size-4" />
                Export CSV
              </Button>
              <Button>
                <Plus aria-hidden="true" className="size-4" />
                Add payee
              </Button>
            </div>
          </ControlsSkeleton>
        }
      />
      <ControlsSkeleton>
        <PayeeFilters search={search} countries={[]} currencies={[]} onFilter={() => {}} />
      </ControlsSkeleton>
      <div className="card overflow-hidden">
        <PayeesSkeleton />
      </div>
    </LoadingRegion>
  )
}
