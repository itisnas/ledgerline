import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import type { AccountListing } from '@/contract'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { TableSkeleton } from '@/web/components/skeletons'
import { pageShown, pagesOf } from '@/domain/paging'
import { countOnPage, rangeOf } from '@/web/lib/paging'
import { times } from '@/web/lib/utils'
import { transactionsQuery } from '../api'
import { TableFooter, TableFooterSkeleton } from '../table-footer'
import { accountIn, hasBalance, rowsOf } from './ledger-rows'
import { PAGE_SIZE, type LedgerSearch } from './ledger-search'
import { LedgerTable } from './ledger-table'

/** "1–16 of 30 · newest first", or what a running balance runs over (canvas TransactionsRunning). */
function shownLines(range: string, accounts: AccountListing[], search: LedgerSearch) {
  if (!hasBalance(accounts, search)) return `Showing ${range} · newest first`

  return `Showing ${range} ${accountIn(accounts, search)?.name} ${search.currency} lines · running balance after each line`
}

interface LedgerProps {
  entityId: string
  accounts: AccountListing[]
  search: LedgerSearch
  onSearch: (change: LedgerSearch) => void
}

function Ledger({ entityId, accounts, search, onSearch }: LedgerProps) {
  const { data: transactions } = useSuspenseQuery(transactionsQuery(entityId))
  if (!transactions.length) {
    return (
      <PanelEmpty title="No transactions yet" className="min-h-75">
        Money in and out of your accounts will appear here.
      </PanelEmpty>
    )
  }

  const rows = rowsOf(transactions, accounts, search)
  const page = pageShown(search.page, rows.length, PAGE_SIZE)
  const shown = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <>
      {rows.length ? (
        <LedgerTable rows={shown} withBalance={hasBalance(accounts, search)} onOpen={(line) => onSearch({ line })} />
      ) : (
        <PanelEmpty title="No transactions match" className="min-h-75">
          Try another search, or clear the filters.
        </PanelEmpty>
      )}
      <TableFooter page={page} pages={pagesOf(rows.length, PAGE_SIZE)} onPage={(next) => onSearch({ page: next })}>
        {rows.length ? shownLines(rangeOf(page, rows.length, PAGE_SIZE), accounts, search) : 'No lines to show'}
      </TableFooter>
    </>
  )
}

/** The page as the accounts count its lines: each row 40px and its border, half of one under the last, then the footer. */
function LedgerSkeleton({ lines, page }: { lines: number; page?: number }) {
  if (!lines) return <div className="min-h-75" />

  const shown = countOnPage(page, lines, PAGE_SIZE)

  return (
    <>
      <TableSkeleton rowHeights={[...times(shown - 1).map(() => 'h-[41px]'), 'h-[40.5px]']} />
      <TableFooterSkeleton />
    </>
  )
}

/** The lines the filters leave, a page at a time, in a panel of their own. */
export function LedgerPanel(props: LedgerProps) {
  const { reset } = useQueryErrorResetBoundary()
  const lines = props.accounts.reduce((sum, account) => sum + account.transactions, 0)

  return (
    <Panel
      label="Transactions"
      skeleton={<LedgerSkeleton lines={lines} page={props.search.page} />}
      what="the transactions"
      onRetry={reset}
    >
      <Ledger {...props} />
    </Panel>
  )
}
