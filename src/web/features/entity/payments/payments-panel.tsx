import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { inTab, type PaymentTab } from '@/domain/banking/payments'
import { entityAccountsQuery } from '@/web/api/entities'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { TableSkeleton } from '@/web/components/skeletons'
import { formatList } from '@/web/lib/format'
import { countOnPage, pageOf, pagesOf, rangeOf } from '@/web/lib/paging'
import { times } from '@/web/lib/utils'
import { paymentsQuery } from '../api'
import { TableFooter, TableFooterSkeleton } from '../table-footer'
import { rowsOf, type PaymentRow } from './payment-rows'
import { PAGE_SIZE } from './payments-search'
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

interface PaymentsProps {
  entityId: string
  tab: PaymentTab
  label: string
  /** From 1; the first when left out. */
  page?: number
  onPage: (page: number) => void
}

function Payments({ entityId, tab, label, page: asked, onPage }: PaymentsProps) {
  const { data: payments } = useSuspenseQuery(paymentsQuery(entityId))
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))

  const rows = rowsOf(
    payments.filter((payment) => inTab(tab, payment)),
    accounts,
  )
  if (!rows.length) return <PanelEmpty title={EMPTY[tab]} className="min-h-75" />

  const page = pageOf(asked, rows.length, PAGE_SIZE)

  return (
    <>
      <PaymentsTable label={label} rows={rows} page={{ index: page - 1, size: PAGE_SIZE }} />
      <TableFooter page={page} pages={pagesOf(rows.length, PAGE_SIZE)} onPage={onPage} numbered>
        {`Showing ${rangeOf(page, rows.length, PAGE_SIZE)}${batchNote(rows)}`}
      </TableFooter>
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

interface PaymentsPanelProps extends PaymentsProps {
  /** The summary's, known before the payments are here. */
  count: number
}

/** One tab's payments, a page at a time. */
export function PaymentsPanel({ count, ...props }: PaymentsPanelProps) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      label={props.label}
      skeleton={<PaymentsSkeleton count={count} page={props.page} />}
      what="the payments"
      onRetry={reset}
    >
      <Payments {...props} />
    </Panel>
  )
}
