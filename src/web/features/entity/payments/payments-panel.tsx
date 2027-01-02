import { hashKey, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PAYMENT_KIND, type PaymentsAsked } from '@/contract'
import type { PaymentTab } from '@/domain/banking/payments'
import { pageShown, pagesOf } from '@/domain/paging'
import { entityAccountsQuery } from '@/web/api/entities'
import { useAnswered } from '@/web/api/use-answered'
import type { DataTableSort } from '@/web/components/data-table'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { formatList } from '@/web/lib/format'
import { rangeOf } from '@/web/lib/paging'
import { paymentsQuery } from '../api'
import { TableFooter } from '../table-footer'
import { rowsOf, type PaymentRow } from './payment-rows'
import { askedFor, FRAME, NEWEST_FIRST, type PaymentsSearch } from './payments-search'
import { PaymentSheet } from './payment-sheet'
import { PaymentsSkeleton } from './payments-skeleton'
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
  const batches = rows.filter(({ kind }) => kind === PAYMENT_KIND.bulk).map(({ id }) => id)
  if (!batches.length) return ''

  return ` · ${formatList(batches)} ${batches.length === 1 ? 'counts' : 'each count'} as one item`
}

/** Nothing on the tab, or nothing the filters leave: said in the footer too, whose changes are read out. */
function NothingToShow({ title, children }: { title: string; children?: string }) {
  return (
    <>
      <PanelEmpty title={title} frame={FRAME}>
        {children}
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
  onSearch: (change: PaymentsSearch) => void
}

/** What the API answers. While it works on a new question the rows are placeholders; the headings and footer stay. */
function Payments({ entityId, label, asked, sort, onSort, onSearch }: PaymentsProps) {
  const { answered, loading } = useAnswered(asked, paymentsQuery(entityId, asked).queryKey)
  const { data } = useSuspenseQuery(paymentsQuery(entityId, answered))
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))

  const { items, page, pageSize, total } = data
  const rows = rowsOf(items, accounts)

  return (
    <>
      {total || loading ? (
        <>
          <PaymentsTable
            label={label}
            rows={rows}
            loading={loading}
            asked={hashKey([asked])}
            sort={sort}
            onSort={onSort}
            onOpen={(payment) => onSearch({ payment })}
          />
          {/* The buttons turn at once, so a second press goes on from the first. */}
          <TableFooter
            page={pageShown(asked.page, total, pageSize)}
            pages={pagesOf(total, pageSize)}
            onPage={(next) => onSearch({ page: next })}
            numbered
          >
            {loading ? 'Loading payments…' : `Showing ${rangeOf(page, total, pageSize)}${batchNote(rows)}`}
          </TableFooter>
        </>
      ) : (
        <NothingToShow title="No payments match">Try another search, or clear the filters.</NothingToShow>
      )}
    </>
  )
}

interface PaymentsPanelProps {
  entityId: string
  tab: PaymentTab
  label: string
  /** The summary's, known before the payments are here. */
  count: number
  /** The filters, the page and the open payment. */
  search: PaymentsSearch
  onSearch: (change: PaymentsSearch) => void
}

/** One tab's payments, a page at a time. */
export function PaymentsPanel({ entityId, tab, label, count, search, onSearch }: PaymentsPanelProps) {
  const { reset } = useQueryErrorResetBoundary()
  const [sort, setSort] = useState<DataTableSort | undefined>(NEWEST_FIRST)
  const asked = askedFor({ ...search, tab }, sort)

  return (
    <>
      <Panel
        label={label}
        skeleton={<PaymentsSkeleton sort={sort} />}
        what="the payments"
        asked={hashKey([asked])}
        onRetry={reset}
      >
        {count ? (
          <Payments entityId={entityId} label={label} asked={asked} sort={sort} onSort={setSort} onSearch={onSearch} />
        ) : (
          <NothingToShow title={EMPTY[tab]} />
        )}
      </Panel>
      {/* Beside the table, so a link's payment opens whatever becomes of the rows behind it. */}
      <PaymentSheet
        entityId={entityId}
        paymentId={search.payment}
        asked={asked}
        onClose={() => onSearch({ payment: undefined })}
      />
    </>
  )
}
