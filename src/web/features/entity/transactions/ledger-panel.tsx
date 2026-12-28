import { hashKey, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import type { AccountListing, TransactionsAsked } from '@/contract'
import { useAnswered } from '@/web/api/use-answered'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { pageShown, pagesOf } from '@/domain/paging'
import { rangeOf } from '@/web/lib/paging'
import { transactionsQuery } from '../api'
import { TableFooter } from '../table-footer'
import { hasRunningBalance, rowsOf } from './ledger-rows'
import { FRAME, isNarrowed, type LedgerSearch } from './ledger-search'
import { LedgerSkeleton } from './ledger-skeleton'
import { LedgerTable } from './ledger-table'

/** "1–16 of 30 · newest first", or what a running balance runs over (canvas TransactionsRunning). */
function shownLines(range: string, accounts: AccountListing[], asked: TransactionsAsked) {
  if (!hasRunningBalance(asked)) return `Showing ${range} · newest first`

  const account = accounts.find(({ id }) => id === asked.accountId)

  return `Showing ${range} ${account?.name} ${asked.currency} lines · running balance after each line`
}

function NoTransactions() {
  return (
    <>
      <PanelEmpty title="No transactions yet" frame={FRAME}>
        Money in and out of your accounts will appear here.
      </PanelEmpty>
      <TableFooter page={1} pages={1}>
        No lines to show
      </TableFooter>
    </>
  )
}

interface LedgerProps {
  entityId: string
  accounts: AccountListing[]
  /** The filters and the page. */
  asked: TransactionsAsked
  onSearch: (change: LedgerSearch) => void
}

/** What the API answers. While it works on a new question the rows are placeholders; the headings and footer stay. */
function Ledger({ entityId, accounts, asked, onSearch }: LedgerProps) {
  const { answered, loading } = useAnswered(asked, transactionsQuery(entityId, asked).queryKey)
  const { data } = useSuspenseQuery(transactionsQuery(entityId, answered))

  const { items, page, pageSize, total } = data
  // The accounts can count a first payment before the ledger has it.
  if (!total && !isNarrowed(answered)) return <NoTransactions />

  const shown = total ? shownLines(rangeOf(page, total, pageSize), accounts, answered) : 'No lines to show'

  return (
    <>
      {total || loading ? (
        <LedgerTable
          rows={rowsOf(items, accounts)}
          withBalance={hasRunningBalance(asked)}
          loading={loading}
          asked={hashKey([asked])}
          onOpen={(line) => onSearch({ line })}
        />
      ) : (
        <PanelEmpty title="No transactions match" frame={FRAME}>
          Try another search, or clear the filters.
        </PanelEmpty>
      )}
      {/* The buttons turn at once, so a second press goes on from the first. */}
      <TableFooter
        page={pageShown(asked.page, total, pageSize)}
        pages={pagesOf(total, pageSize)}
        onPage={(next) => onSearch({ page: next })}
      >
        {loading ? 'Loading transactions…' : shown}
      </TableFooter>
    </>
  )
}

/** The lines the filters leave, a page at a time, in a panel of their own. */
export function LedgerPanel(props: LedgerProps) {
  const { accounts, asked } = props
  const { reset } = useQueryErrorResetBoundary()
  const lines = accounts.reduce((sum, account) => sum + account.transactions, 0)

  return (
    <Panel
      label="Transactions"
      skeleton={<LedgerSkeleton asked={asked} />}
      what="the transactions"
      asked={hashKey([asked])}
      onRetry={reset}
    >
      {lines ? <Ledger {...props} /> : <NoTransactions />}
    </Panel>
  )
}
