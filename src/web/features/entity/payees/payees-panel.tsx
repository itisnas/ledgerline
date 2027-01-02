import { hashKey, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import type { PayeesAsked } from '@/contract'
import { pageShown, pagesOf } from '@/domain/paging'
import { useAnswered } from '@/web/api/use-answered'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { rangeOf } from '@/web/lib/paging'
import { payeesQuery } from '../api'
import { TableFooter } from '../table-footer'
import { askedFor, FRAME, type PayeesSearch } from './payees-search'
import { PayeesSkeleton } from './payees-skeleton'
import { PayeesTable } from './payees-table'

interface PayeesProps {
  entityId: string
  asked: PayeesAsked
  onSearch: (change: PayeesSearch) => void
}

/** What the API answers. While it works on another page the rows are placeholders; the headings and footer stay. */
function Payees({ entityId, asked, onSearch }: PayeesProps) {
  const { answered, loading } = useAnswered(asked, payeesQuery(entityId, asked).queryKey)
  const { data } = useSuspenseQuery(payeesQuery(entityId, answered))
  const { items, page, pageSize, total } = data

  // Said in the footer too, whose changes are read out.
  if (!total && !loading) {
    return (
      <>
        <PanelEmpty title="No payees match" frame={FRAME}>
          Try another search, or clear the filters.
        </PanelEmpty>
        <TableFooter page={1} pages={1}>
          No payees to show
        </TableFooter>
      </>
    )
  }

  return (
    <>
      <PayeesTable rows={items} loading={loading} asked={hashKey([asked])} />
      {/* The buttons turn at once, so a second press goes on from the first. */}
      <TableFooter
        page={pageShown(asked.page, total, pageSize)}
        pages={pagesOf(total, pageSize)}
        onPage={(next) => onSearch({ page: next })}
      >
        {loading ? 'Loading payees…' : `Showing ${rangeOf(page, total, pageSize)}`}
      </TableFooter>
    </>
  )
}

interface PayeesPanelProps {
  entityId: string
  search: PayeesSearch
  onSearch: (change: PayeesSearch) => void
}

/** The saved payees, a page at a time. */
export function PayeesPanel({ entityId, search, onSearch }: PayeesPanelProps) {
  const { reset } = useQueryErrorResetBoundary()
  const asked = askedFor(search)

  return (
    <Panel label="Payees" skeleton={<PayeesSkeleton />} what="the payees" asked={hashKey([asked])} onRetry={reset}>
      <Payees entityId={entityId} asked={asked} onSearch={onSearch} />
    </Panel>
  )
}
