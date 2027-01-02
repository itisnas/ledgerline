import { hashKey, keepPreviousData, useQuery, useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState } from 'react'
import type { AuditAsked, PageOfAudit } from '@/contract'
import { Button } from '@/web/components/button'
import type { DataTableSort } from '@/web/components/data-table'
import { PageHeader } from '@/web/components/page-header'
import { Panel } from '@/web/components/panel'
import { downloadCsv } from '@/web/lib/csv'
import { pagesOf } from '@/domain/paging'
import { rangeOf } from '@/web/lib/paging'
import { auditPeopleQuery, auditQuery, useExportAudit } from '../api'
import { auditCsv } from './audit-csv'
import { AuditFilters } from './audit-filters'
import { askedFor, AUDIT_SUBTITLE, NEWEST_FIRST, PAGE_SIZE, withKnownPerson, type AuditSearch } from './audit-search'
import { AuditSkeleton, AuditTable } from './audit-table'

/** "1–10 of 34 entries"; nothing until the log is here. */
function shownEntries(log: PageOfAudit | undefined) {
  if (!log) return ''
  if (!log.total) return 'No entries'

  return `${rangeOf(log.page, log.total, log.pageSize)} entries`
}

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

interface ExportButtonProps {
  asked: AuditAsked
  /** Nothing to export: no entries, or none here yet. */
  empty: boolean
}

/** Saves every entry the filters leave, as a CSV. */
function ExportButton({ asked, empty }: ExportButtonProps) {
  const { mutate: exportEntries, isPending } = useExportAudit((entries) =>
    downloadCsv('ledgerline-audit-log.csv', auditCsv(entries)),
  )

  return (
    <Button
      variant="secondary"
      disabled={empty}
      loading={isPending}
      // It keeps focus while it works, for whoever pressed it by keyboard.
      focusableWhenDisabled={isPending}
      onClick={() => exportEntries(asked)}
    >
      {!isPending && <Download aria-hidden="true" className="size-3.5" />}
      {isPending ? 'Exporting…' : 'Export CSV'}
    </Button>
  )
}

interface AuditPageProps {
  search: AuditSearch
  onSearch: (search: AuditSearch) => void
}

/** Every action in the console, newest first, append-only (canvas CmpAudit). */
export function AuditPage({ search: linked, onSearch }: AuditPageProps) {
  const { reset } = useQueryErrorResetBoundary()
  const [sort, setSort] = useState<DataTableSort | undefined>(NEWEST_FIRST)
  const { data: people = [] } = useQuery(auditPeopleQuery())
  const search = withKnownPerson(linked, people)
  const asked = askedFor(search, sort)
  // Watched, not suspended on: the filters and page buttons stand while the log loads.
  const { data: log, isPlaceholderData } = useQuery({ ...auditQuery(asked), placeholderData: keepPreviousData })

  const total = log?.total ?? 0
  // Not known when a page can't be loaded: the way back stays open.
  const pages = log ? pagesOf(total, PAGE_SIZE) : (asked.page ?? 1)

  // A new filter starts from the first page of what it leaves.
  const filter = (change: AuditSearch) => onSearch({ ...search, ...change, page: undefined })

  return (
    <>
      <PageHeader title="Audit log" subtitle={AUDIT_SUBTITLE} actions={<ExportButton asked={asked} empty={!total} />} />
      <AuditFilters
        search={search}
        people={people}
        shown={isPlaceholderData ? 'Loading entries…' : shownEntries(log)}
        onFilter={filter}
      />
      <Panel
        skeleton={<AuditSkeleton sort={sort} />}
        what="the audit log"
        asked={hashKey([asked])}
        onRetry={reset}
        label="Audit log"
      >
        <AuditTable asked={asked} sort={sort} onSort={setSort} />
      </Panel>
      {/* The buttons turn at once, so a second press goes on from the first. */}
      <Pager
        page={Math.min(asked.page ?? 1, pages)}
        pages={pages}
        onPage={(next) => onSearch({ ...search, page: next })}
      />
    </>
  )
}
