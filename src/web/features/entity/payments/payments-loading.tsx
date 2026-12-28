import { useLocation } from '@tanstack/react-router'
import { Download, Plus, Upload } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { Skeleton } from '@/web/components/skeleton'
import { ControlsSkeleton, LoadingRegion } from '@/web/components/skeletons'
import { FiltersButton } from './filters-button'
import { PaymentFilters } from './payment-filters'
import { filtersInUse, NEWEST_FIRST, PaymentsSearch, TAB_LABEL, TABS } from './payments-search'
import { PaymentsSkeleton } from './payments-skeleton'

/** The page while the entity loads: its actions, tabs and table hold their places from the start. */
export function PaymentsLoading() {
  const search = PaymentsSearch.parse(useLocation({ select: (location) => location.search }))
  const inUse = filtersInUse(search)

  return (
    <LoadingRegion what="payments">
      <PageHeader
        title="Payments"
        actions={
          <ControlsSkeleton>
            <div className="flex items-center gap-2">
              <Button variant="secondary">
                <Download aria-hidden="true" className="size-4" />
                Export CSV
              </Button>
              <Button variant="secondary">
                <Upload aria-hidden="true" className="size-4" />
                Bulk upload
              </Button>
              <Button>
                <Plus aria-hidden="true" className="size-4" />
                New payment
              </Button>
            </div>
          </ControlsSkeleton>
        }
      />
      <div className="flex flex-col gap-4">
        <ControlsSkeleton>
          <div className="flex items-center justify-between border-b border-line">
            {/* Each as wide as its tab, whose count isn't known yet. */}
            <div className="flex gap-1">
              {TABS.map((tab) => (
                <span key={tab} className="flex h-9 items-center px-2.75 text-table font-medium">
                  <Skeleton className="h-3">
                    {TAB_LABEL[tab]} <span className="ms-1.5 tab-count">0</span>
                  </Skeleton>
                </span>
              ))}
            </div>
            <FiltersButton inUse={inUse} open={false} onToggle={() => {}} />
          </div>
        </ControlsSkeleton>
        {inUse > 0 && (
          <ControlsSkeleton>
            <PaymentFilters search={search} accounts={[]} currencies={[]} onFilter={() => {}} />
          </ControlsSkeleton>
        )}
        <div className="card overflow-hidden">
          <PaymentsSkeleton sort={NEWEST_FIRST} />
        </div>
      </div>
    </LoadingRegion>
  )
}
