import { useQuery, useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { Button } from '@/web/components/button'
import { PageHeader } from '@/web/components/page-header'
import { Panel } from '@/web/components/panel'
import { TableSkeleton } from '@/web/components/skeletons'
import { times } from '@/web/lib/utils'
import { auditQuery } from '../api'
import { downloadCsv } from './audit-csv'
import { AuditFilters } from './audit-filters'
import { PAGE_SIZE, pageOf, shownOf, type AuditSearch } from './audit-search'
import { AuditTable } from './audit-table'

type AuditPageProps = {
  search: AuditSearch
  onSearch: (search: AuditSearch) => void
}

/** A page of rows, each 36px and its border, as the table draws them. */
const LOADING_ROW_HEIGHTS = times(PAGE_SIZE).map(() => 'h-[37px]')

type PagerProps = { page: number; pages: number; onPage: (page: number) => void }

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

/** Every action in the console, newest first, append-only (canvas CmpAudit). */
export function AuditPage({ search, onSearch }: AuditPageProps) {
  const { reset } = useQueryErrorResetBoundary()
  const { data: entries } = useQuery(auditQuery())
  const shown = entries && shownOf(entries, search)
  const page = pageOf(search, shown?.length ?? 0)
  const pages = Math.ceil((shown?.length ?? 0) / PAGE_SIZE)

  // A new filter starts from the first page of what it leaves.
  const filter = (change: AuditSearch) => onSearch({ ...search, ...change, page: undefined })

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Every action in the console, newest first. Append-only: nothing here can be edited or deleted."
        actions={
          <Button variant="secondary" disabled={!shown?.length} onClick={() => shown && downloadCsv(shown)}>
            <Download aria-hidden="true" className="size-3.5" />
            Export CSV
          </Button>
        }
      />
      <AuditFilters search={search} entries={entries ?? []} page={page} total={shown?.length} onFilter={filter} />
      <Panel
        skeleton={<TableSkeleton rowHeights={LOADING_ROW_HEIGHTS} />}
        what="the audit log"
        onRetry={reset}
        label="Audit log"
      >
        <AuditTable search={search} />
      </Panel>
      <Pager page={page} pages={pages} onPage={(next) => onSearch({ ...search, page: next })} />
    </>
  )
}
