import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import type { AccountListing } from '@/contract'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { Skeleton } from '@/web/components/skeleton'
import { TableSkeleton } from '@/web/components/skeletons'
import { pageOf, pagesOf, rangeOf } from '@/web/lib/paging'
import { times } from '@/web/lib/utils'
import { transactionsQuery } from '../api'
import { LedgerFooter } from './ledger-footer'
import { accountIn, hasBalance, rowsOf } from './ledger-rows'
import { PAGE_SIZE, type LedgerSearch } from './ledger-search'
import { LedgerTable } from './ledger-table'

type LedgerProps = {
  entityId: string
  accounts: AccountListing[]
  search: LedgerSearch
  onSearch: (change: LedgerSearch) => void
}

/** "1–16 of 30 · newest first", or what a running balance runs over (canvas TransactionsRunning). */
function shownLines(range: string, accounts: AccountListing[], search: LedgerSearch) {
  if (!hasBalance(accounts, search)) return `Showing ${range} · newest first`

  return `Showing ${range} ${accountIn(accounts, search)?.name} ${search.currency} lines · running balance after each line`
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
  const page = pageOf(search.page, rows.length, PAGE_SIZE)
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
      <LedgerFooter page={page} pages={pagesOf(rows.length, PAGE_SIZE)} onPage={(next) => onSearch({ page: next })}>
        {rows.length ? shownLines(rangeOf(page, rows.length, PAGE_SIZE), accounts, search) : 'No lines to show'}
      </LedgerFooter>
    </>
  )
}

/** The page as the accounts count its lines: each row 40px and its border, half of one under the last, then the footer. */
function LedgerSkeleton({ lines, page: asked }: { lines: number; page?: number }) {
  if (!lines) return <div className="min-h-75" />

  const before = (pageOf(asked, lines, PAGE_SIZE) - 1) * PAGE_SIZE
  const shown = Math.min(lines - before, PAGE_SIZE)

  return (
    <>
      <TableSkeleton rowHeights={[...times(shown - 1).map(() => 'h-[41px]'), 'h-[40.5px]']} />
      <div aria-hidden="true" className="flex h-12.25 items-center border-t border-line px-4">
        <Skeleton className="h-2.5 w-44" />
      </div>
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
