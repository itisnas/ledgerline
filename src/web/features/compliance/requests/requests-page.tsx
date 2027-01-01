import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react'
import { REQUEST_KIND, type QueuedRequest } from '@/contract'
import { inReview } from '@/domain/banking/requests'
import { PageHeader } from '@/web/components/page-header'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { Skeleton } from '@/web/components/skeleton'
import { TableSkeleton } from '@/web/components/skeletons'
import { TabCount, Tabs, TabsContent, TabsList, TabsTrigger } from '@/web/components/tabs'
import { requestsQuery } from '../api'
import { RejectCard } from './reject-card'
import { RequestsTab, type RequestsSearch } from './requests-search'
import { RequestsTable, type OnReject } from './requests-table'

type TabSpec = {
  kind: QueuedRequest['kind']
  label: string
  empty: string
  /** The seeded rows' heights: one line each. */
  loadingRows: string[]
}

const TAB: Record<RequestsTab, TabSpec> = {
  'sub-accounts': {
    kind: REQUEST_KIND.sub_account,
    label: 'Sub-accounts',
    empty: 'No sub-accounts asked for.',
    loadingRows: ['h-[37px]', 'h-9'],
  },
  'virtual-ibans': {
    kind: REQUEST_KIND.virtual_iban,
    label: 'Virtual IBANs',
    empty: 'No virtual IBANs asked for.',
    loadingRows: ['h-9'],
  },
}

function TabTable({ tab, onReject }: { tab: RequestsTab; onReject: OnReject }) {
  const { data: requests } = useSuspenseQuery(requestsQuery())
  const { kind, label, empty } = TAB[tab]
  const shown = requests.filter((request) => request.kind === kind)

  if (!shown.length) return <PanelEmpty title={empty} />

  return <RequestsTable requests={shown} label={label} onReject={onReject} />
}

/**
 * Moves the focus to `box` when the element in it that had it is gone, as a decided request's buttons and card are,
 * whoever decided it. Returns what `box` needs to know where the focus last was.
 */
function useKeepFocus(box: RefObject<HTMLElement | null>) {
  const last = useRef<Element>(null)

  useEffect(() => {
    if (last.current?.isConnected !== false) return

    if (document.activeElement === document.body) box.current?.focus()
    // Seen to once: a later click on the bare page isn't a lost focus.
    last.current = null
  })

  return (event: FocusEvent) => {
    last.current = event.target
  }
}

/** A tab's table, and under it the card that asks why a request is rejected. */
function RequestsOn({ tab }: { tab: RequestsTab }) {
  const { reset } = useQueryErrorResetBoundary()
  const { data: requests = [] } = useQuery(requestsQuery())
  const [rejectingId, setRejectingId] = useState<string>()
  const panel = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement>(null)
  const noteFocus = useKeepFocus(panel)

  // Gone from here once it's decided, by a colleague too.
  const rejecting = requests.find((request) => request.id === rejectingId && inReview(request))

  const openCard: OnReject = (request, button) => {
    opener.current = button
    setRejectingId(request.id)
  }

  const cancel = () => {
    setRejectingId(undefined)
    opener.current?.focus()
  }

  return (
    <TabsContent ref={panel} value={tab} onFocus={noteFocus} className="flex flex-col gap-4">
      <Panel
        label={TAB[tab].label}
        skeleton={<TableSkeleton rowHeights={TAB[tab].loadingRows} />}
        what="the requests"
        onRetry={reset}
      >
        <TabTable tab={tab} onReject={openCard} />
      </Panel>
      {rejecting && <RejectCard key={rejecting.id} request={rejecting} onCancel={cancel} />}
      <p className="text-caption text-ink-muted">
        Approve makes the account Active on the client’s side straight away.
      </p>
    </TabsContent>
  )
}

interface RequestsPageProps {
  search: RequestsSearch
  onSearch: (search: RequestsSearch) => void
}

/** What live entities have asked compliance for, a tab per kind (canvas CmpRequests). */
export function RequestsPage({ search, onSearch }: RequestsPageProps) {
  const { data: requests } = useQuery(requestsQuery())
  const { tab = 'sub-accounts' } = search

  // What waits to be decided, as the sidebar's badge counts it; decided ones stay in the table.
  const waiting = (kind: QueuedRequest['kind']) =>
    (requests ?? []).filter((request) => request.kind === kind && inReview(request)).length

  return (
    <>
      <PageHeader
        title="Sub-account requests"
        subtitle="New sub-accounts and virtual IBANs asked for by live entities."
      />
      <Tabs value={tab} onValueChange={(value: RequestsTab) => onSearch({ tab: value })} className="gap-6">
        <TabsList aria-label="Request type">
          {RequestsTab.options.map((each) => (
            <TabsTrigger key={each} value={each}>
              {TAB[each].label}
              {requests ? (
                <TabCount count={waiting(TAB[each].kind)} />
              ) : (
                <Skeleton className="h-4.5 w-5.25 rounded-full" />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {/* Keyed, so leaving a tab drops a rejection begun on it. */}
        <RequestsOn key={tab} tab={tab} />
      </Tabs>
    </>
  )
}
