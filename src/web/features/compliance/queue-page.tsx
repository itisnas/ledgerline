import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import type { QueueItem } from '@/contract'
import { inTab, SLA_DAYS, type QueueTab } from '@/domain/compliance-queue'
import { meQuery } from '@/web/api/session'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty, Skeleton } from '@/web/components/panel'
import { TabCount, Tabs, TabsContent, TabsList, TabsTrigger } from '@/web/components/tabs'
import { queueQuery } from './api'
import { matchesSearch, shownTab, TABS, type QueueSearch } from './queue-search'
import { QueueTable } from './queue-table'
import { QueueToolbar } from './queue-toolbar'

type QueuePageProps = {
  search: QueueSearch
  onSearch: (search: QueueSearch) => void
}

const TAB_LABEL: Record<QueueTab, string> = {
  unassigned: 'Unassigned',
  mine: 'My reviews',
  review: 'All in review',
  client: 'Waiting on client',
  decided: 'Decided',
}

/** The cases on the tab that pass the search and filters. */
const shownOn = (tab: QueueTab, items: QueueItem[], search: QueueSearch, you: string) =>
  items.filter((item) => inTab(tab, item, you) && matchesSearch(item, search))

function TableSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex h-9 items-center border-b border-line ps-2.5">
        <Skeleton className="h-2.5 w-20" />
      </div>
      {/* The seeded tab's rows: one line, then one with the "Changed since review" tag under the name. */}
      {['h-[37px]', 'h-[62.5px]'].map((height) => (
        <div key={height} className={`flex items-center gap-6 border-b border-line ps-2.5 last:border-b-0 ${height}`}>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-40" />
        </div>
      ))}
    </div>
  )
}

function TabTable({ tab, search }: { tab: QueueTab; search: QueueSearch }) {
  const { data: items } = useSuspenseQuery(queueQuery())
  const { data: me } = useSuspenseQuery(meQuery())
  const shown = shownOn(tab, items, search, me.name)

  if (!shown.length) return <PanelEmpty title="No applications match." />

  return <QueueTable items={shown} label={TAB_LABEL[tab]} you={me.name} />
}

/** The console's queue (canvas CmpQueue): a tab per stage, then search and filters over the tab's cases. */
export function QueuePage({ search, onSearch }: QueuePageProps) {
  const { reset } = useQueryErrorResetBoundary()
  const { data: me } = useSuspenseQuery(meQuery())
  const { data: items } = useQuery(queueQuery())

  const tab = shownTab(items ?? [], search, me.name)
  // Each tab counts all its cases; the status line after the filters counts what they leave.
  const count = (queueTab: QueueTab) => (items ?? []).filter((item) => inTab(queueTab, item, me.name)).length

  return (
    <>
      <PageHeader title="Applications" subtitle="Onboarding applications from clients, oldest first." />
      <Tabs value={tab} onValueChange={(value: QueueTab) => onSearch({ ...search, tab: value })} className="gap-6">
        <TabsList aria-label="Queue">
          {TABS.map((queueTab) => (
            <TabsTrigger key={queueTab} value={queueTab}>
              {TAB_LABEL[queueTab]}
              {items ? <TabCount count={count(queueTab)} /> : <Skeleton className="h-4.5 w-5.25 rounded-full" />}
            </TabsTrigger>
          ))}
        </TabsList>
        <QueueToolbar
          items={items ?? []}
          search={search}
          onSearch={onSearch}
          shown={items && shownOn(tab, items, search, me.name).length}
          you={me.name}
        />
        {TABS.map((queueTab) => (
          <TabsContent key={queueTab} value={queueTab} className="flex flex-col gap-4">
            <Panel skeleton={<TableSkeleton />} what="the queue" onRetry={reset}>
              <TabTable tab={queueTab} search={search} />
            </Panel>
            <p className="-mt-2 text-caption text-ink-muted">{`Time in queue counts working days since submission: amber after ${SLA_DAYS - 1}, red after ${SLA_DAYS}, the SLA.`}</p>
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
