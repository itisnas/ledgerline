import { useLocation } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { ControlsSkeleton, LoadingRegion } from '@/web/components/skeletons'
import { LedgerFilters } from './ledger-filters'
import { askedFor, LedgerSearch } from './ledger-search'
import { LedgerSkeleton } from './ledger-skeleton'

/** The page while the entity and its accounts load: its controls and table hold their places from the start. */
export function TransactionsLoading() {
  const search = LedgerSearch.parse(useLocation({ select: (location) => location.search }))

  return (
    <LoadingRegion what="transactions">
      <PageHeader
        title="Transactions"
        actions={
          <ControlsSkeleton>
            <Button variant="secondary">
              <Download aria-hidden="true" className="size-3.5" />
              Export CSV
            </Button>
          </ControlsSkeleton>
        }
      />
      <ControlsSkeleton>
        <LedgerFilters search={search} accounts={[]} onFilter={() => {}} />
      </ControlsSkeleton>
      <div className="card overflow-hidden">
        <LedgerSkeleton asked={askedFor(search)} />
      </div>
    </LoadingRegion>
  )
}
