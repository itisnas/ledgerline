import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { Download, ListFilter, Plus, Upload } from 'lucide-react'
import type { Entity } from '@/contract'
import { EXPORT, MAKE_PAYMENTS } from '@/domain/banking/access'
import type { PaymentTab } from '@/domain/banking/payments'
import { isInPreview } from '@/domain/onboarding/applications'
import { entitiesQuery, entityAccountsQuery, summaryQuery } from '@/web/api/entities'
import { Can, Refused } from '@/web/components/access'
import { CountBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { ButtonLink } from '@/web/components/button-link'
import { PageHeader } from '@/web/components/page-header'
import { TabCount, Tabs, TabsContent, TabsList, TabsTrigger } from '@/web/components/tabs'
import { useToggle } from '@/web/lib/use-toggle'
import { paymentsQuery } from '../api'
import { NoPayments } from './no-payments'
import { PaymentFilters } from './payment-filters'
import { PaymentsPanel } from './payments-panel'
import { filtersInUse, TABS, type PaymentsSearch } from './payments-search'
import { SamplePayments } from './sample-payments'

const TAB_LABEL: Record<PaymentTab, string> = {
  all: 'All',
  awaitingApproval: 'Awaiting approval',
  scheduled: 'Scheduled',
  drafts: 'Drafts',
  failed: 'Failed',
}

/** The tab's table and region: "All" says nothing away from its tab. */
const tableLabel = (tab: PaymentTab) => (tab === 'all' ? 'All payments' : TAB_LABEL[tab])

function PaymentsActions({ entityId }: { entityId: string }) {
  return (
    <div className="flex items-center gap-2">
      <Can do={EXPORT}>
        <Refused reason="Payment exports are coming soon.">
          <Button variant="secondary">
            <Download aria-hidden="true" className="size-4" />
            Export CSV
          </Button>
        </Refused>
      </Can>
      <Can do={MAKE_PAYMENTS}>
        <ButtonLink to="/entities/$entityId/payments/bulk" params={{ entityId }} variant="secondary">
          <Upload aria-hidden="true" className="size-4" />
          Bulk upload
        </ButtonLink>
        <ButtonLink to="/entities/$entityId/payments/new" params={{ entityId }} variant="primary">
          <Plus aria-hidden="true" className="size-4" />
          New payment
        </ButtonLink>
      </Can>
    </div>
  )
}

interface FiltersButtonProps {
  inUse: number
  open: boolean
  onToggle: () => void
}

/** Shows and hides the filters, counting those in use so a closed row can't narrow the table unseen. */
function FiltersButton({ inUse, open, onToggle }: FiltersButtonProps) {
  return (
    <Button
      variant="secondary"
      size="sm"
      aria-expanded={open}
      aria-label={inUse ? `Filters, ${inUse} in use` : undefined}
      onClick={onToggle}
    >
      <ListFilter aria-hidden="true" className="size-3.5" />
      Filters
      {inUse > 0 && <CountBadge count={inUse} />}
    </Button>
  )
}

interface PaymentsPageProps {
  entityId: string
  search: PaymentsSearch
  /** What changes in the search; the rest of it stays. */
  onSearch: (change: PaymentsSearch) => void
}

/** A tab per stage a payment waits in, each with its count, over that tab's payments. */
function PaymentTabs({ entityId, search: asked, onSearch }: PaymentsPageProps) {
  // Critical data, loaded by the entity's layout: the counts are right in the first frame.
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))
  // Watched, not suspended on: the tabs and filters stand while the table loads.
  const { data: accounts = [] } = useQuery(entityAccountsQuery(entityId))
  const { data: payments = [] } = useQuery(paymentsQuery(entityId))

  // An account that isn't the entity's, from an old link, filters nothing.
  const search = { ...asked, account: accounts.find(({ id }) => id === asked.account)?.id }
  const [open, filterRow] = useToggle(filtersInUse(asked) > 0)

  // A new tab or filter starts from its first page. All is the page's own address, so it isn't written there.
  const openTab = (next: PaymentTab) =>
    onSearch({ tab: next === 'all' ? undefined : next, status: undefined, page: undefined })
  const filter = (change: PaymentsSearch) => onSearch({ ...change, page: undefined })

  return (
    <Tabs value={search.tab ?? 'all'} onValueChange={openTab} className="gap-4">
      <div className="flex items-center justify-between border-b border-line">
        <TabsList aria-label="Payments" className="w-auto border-b-0">
          {TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {TAB_LABEL[tab]} <TabCount count={summary.payments[tab]} />
            </TabsTrigger>
          ))}
        </TabsList>
        <FiltersButton inUse={filtersInUse(search)} open={open} onToggle={filterRow.toggle} />
      </div>
      {open && <PaymentFilters search={search} accounts={accounts} payments={payments} onFilter={filter} />}
      {TABS.map((tab) => (
        <TabsContent key={tab} value={tab}>
          <PaymentsPanel
            entityId={entityId}
            tab={tab}
            label={tableLabel(tab)}
            count={summary.payments[tab]}
            search={search}
            onPage={(page) => onSearch({ page })}
          />
        </TabsContent>
      ))}
    </Tabs>
  )
}

interface PaymentsBodyProps extends PaymentsPageProps {
  entity: Entity
}

/** A live entity's payments under their tabs, or a way to make the first one. */
function PaymentsBody({ entity, ...page }: PaymentsBodyProps) {
  const { data: summary } = useSuspenseQuery(summaryQuery(entity.id))

  return summary.payments.all ? <PaymentTabs {...page} /> : <NoPayments entity={entity} />
}

/** Every payment an entity sends (canvas Payments). */
export function PaymentsPage(props: PaymentsPageProps) {
  const { entityId } = props
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find(({ id }) => id === entityId)
  if (!entity) throw notFound()

  return (
    <>
      <PageHeader title="Payments" actions={<PaymentsActions entityId={entityId} />} />
      {isInPreview(entity) ? <SamplePayments entityId={entityId} /> : <PaymentsBody {...props} entity={entity} />}
    </>
  )
}
