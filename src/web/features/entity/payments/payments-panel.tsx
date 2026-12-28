import { hashKey, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import type { PaymentsAsked } from '@/contract'
import type { PaymentTab } from '@/domain/banking/payments'
import { pageShown, pagesOf } from '@/domain/paging'
import { entityAccountsQuery } from '@/web/api/entities'
import type { DataTableSort } from '@/web/components/data-table'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { TableSkeleton } from '@/web/components/skeletons'
import { formatList } from '@/web/lib/format'
import { countOnPage, rangeOf } from '@/web/lib/paging'
import { cn, times } from '@/web/lib/utils'
import { paymentsQuery } from '../api'
import { TableFooter, TableFooterSkeleton } from '../table-footer'
import { rowsOf, type PaymentRow } from './payment-rows'
import { askedFor, NEWEST_FIRST, PAGE_SIZE, type PaymentsSearch } from './payments-search'
import { PaymentsTable } from './payments-table'

/** What a tab with no payments says; All with none is the whole page's empty state. */
const EMPTY: Record<PaymentTab, string> = {
  all: 'No payments yet',
  awaitingApproval: 'Nothing awaiting approval',
  scheduled: 'Nothing scheduled',
  drafts: 'No drafts',
  failed: 'No failed payments',
}

/** " · BATCH-2207 counts as one item", so nobody looks for its payments in the total (canvas Payments). */
function batchNote(rows: PaymentRow[]) {
  const batches = rows.filter(({ kind }) => kind === 'Bulk').map(({ id }) => id)
  if (!batches.length) return ''

  return ` · ${formatList(batches)} ${batches.length === 1 ? 'counts' : 'each count'} as one item`
}

/** The filters leave nothing: said in the footer too, whose changes are read out. */
function NoMatches() {
  return (
    <>
      <PanelEmpty title="No payments match" className="min-h-75">
        Try another search, or clear the filters.
      </PanelEmpty>
      <TableFooter page={1} pages={1}>
        No payments to show
      </TableFooter>
    </>
  )
}

interface PaymentsProps {
  entityId: string
  label: string
  asked: PaymentsAsked
  sort?: DataTableSort
  onSort: (sort?: DataTableSort) => void
  onPage: (page: number) => void
}

/** What the API answers. While it works on a new question the last answer stays, dimmed (spec: refetches). */
function Payments({ entityId, label, asked, sort, onSort, onPage }: PaymentsProps) {
  const answered = useDeferredValue(asked)
  const { data } = useSuspenseQuery(paymentsQuery(entityId, answered))
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))

  const { items, page, pageSize, total } = data
  const rows = rowsOf(items, accounts)
  const refreshing = hashKey([asked]) !== hashKey([answered])

  return (
    <>
      {refreshing && <div role="progressbar" aria-label="Updating the payments" className="refresh-line" />}
      <div aria-busy={refreshing} className={cn(refreshing && 'text-ink-muted')}>
        {total ? (
          <>
            <PaymentsTable label={label} rows={rows} sort={sort} onSort={onSort} />
            {/* The buttons turn at once, so a second press goes on from the first; the text is about the rows shown. */}
            <TableFooter
              page={pageShown(asked.page, total, pageSize)}
              pages={pagesOf(total, pageSize)}
              onPage={onPage}
              numbered
            >
              {`Showing ${rangeOf(page, total, pageSize)}${batchNote(rows)}`}
            </TableFooter>
          </>
        ) : (
          <NoMatches />
        )}
      </div>
    </>
  )
}

/** The page as the tab counts its payments: each row 44px, then the footer. */
function PaymentsSkeleton({ count, page }: { count: number; page?: number }) {
  if (!count) return <div className="min-h-75" />

  const shown = countOnPage(page, count, PAGE_SIZE)

  return (
    <>
      <TableSkeleton rowHeights={times(shown).map(() => 'h-11')} />
      <TableFooterSkeleton />
    </>
  )
}

interface PaymentsPanelProps {
  entityId: string
  tab: PaymentTab
  label: string
  /** The summary's, known before the payments are here. */
  count: number
  /** The filters and the page. */
  search: PaymentsSearch
  onPage: (page: number) => void
}

/** One tab's payments, a page at a time. */
export function PaymentsPanel({ entityId, tab, label, count, search, onPage }: PaymentsPanelProps) {
  const { reset } = useQueryErrorResetBoundary()
  const [sort, setSort] = useState<DataTableSort | undefined>(NEWEST_FIRST)
  const asked = askedFor({ ...search, tab }, sort)

  return (
    <Panel
      label={label}
      skeleton={<PaymentsSkeleton count={count} page={search.page} />}
      what="the payments"
      asked={hashKey([asked])}
      onRetry={reset}
    >
      {count ? (
        <Payments entityId={entityId} label={label} asked={asked} sort={sort} onSort={setSort} onPage={onPage} />
      ) : (
        <PanelEmpty title={EMPTY[tab]} className="min-h-75" />
      )}
    </Panel>
  )
}
