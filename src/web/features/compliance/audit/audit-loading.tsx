import { useLocation } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { ControlsSkeleton, LoadingRegion } from '@/web/components/skeletons'
import { AuditFilters } from './audit-filters'
import { AUDIT_SUBTITLE, AuditSearch } from './audit-search'
import { AuditSkeleton } from './audit-table'

/** The page while the console loads: its controls and table hold their places from the start. */
export function AuditLoading() {
  const search = AuditSearch.parse(useLocation({ select: (location) => location.search }))

  return (
    <LoadingRegion what="the audit log">
      <PageHeader
        title="Audit log"
        subtitle={AUDIT_SUBTITLE}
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
        <AuditFilters search={search} entries={[]} page={1} total={undefined} onFilter={() => {}} />
      </ControlsSkeleton>
      <div className="card overflow-hidden">
        <AuditSkeleton />
      </div>
    </LoadingRegion>
  )
}
