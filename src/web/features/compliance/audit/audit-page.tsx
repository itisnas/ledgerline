import { useQuery, useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { Panel } from '@/web/components/panel'
import { downloadCsv } from '@/web/lib/csv'
import { pageShown, pagesOf } from '@/domain/paging'
import { auditQuery } from '../api'
import { auditCsv } from './audit-csv'
import { AuditFilters } from './audit-filters'
import { AUDIT_SUBTITLE, PAGE_SIZE, shownOf, type AuditSearch } from './audit-search'
import { AuditSkeleton, AuditTable } from './audit-table'

interface PagerProps {
  page: number
  pages: number
  onPage: (page: number) => void
}

function Pager({ page, pages, onPage }: PagerProps) {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </div>
  )
}

interface AuditPageProps {
  search: AuditSearch
  onSearch: (search: AuditSearch) => void
}

/** Every action in the console, newest first, append-only (canvas CmpAudit). */
export function AuditPage({ search, onSearch }: AuditPageProps) {
  const { reset } = useQueryErrorResetBoundary()
  const { data: entries } = useQuery(auditQuery())
  const shown = entries && shownOf(entries, search)
  const total = shown?.length ?? 0
  const page = pageShown(search.page, total, PAGE_SIZE)

  // A new filter starts from the first page of what it leaves.
  const filter = (change: AuditSearch) => onSearch({ ...search, ...change, page: undefined })

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle={AUDIT_SUBTITLE}
        actions={
          <Button
            variant="secondary"
            disabled={!shown?.length}
            onClick={() => shown && downloadCsv('ledgerline-audit-log.csv', auditCsv(shown))}
          >
            <Download aria-hidden="true" className="size-3.5" />
            Export CSV
          </Button>
        }
      />
      <AuditFilters search={search} entries={entries ?? []} page={page} total={shown?.length} onFilter={filter} />
      <Panel skeleton={<AuditSkeleton />} what="the audit log" onRetry={reset} label="Audit log">
        <AuditTable search={search} />
      </Panel>
      <Pager page={page} pages={pagesOf(total, PAGE_SIZE)} onPage={(next) => onSearch({ ...search, page: next })} />
    </>
  )
}
