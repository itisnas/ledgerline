import { useSuspenseQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { Download, ListFilter, Plus, Upload } from 'lucide-react'
import type { Entity } from '@/contract'
import { EXPORT, MAKE_PAYMENTS } from '@/domain/banking/access'
import type { PaymentTab } from '@/domain/banking/payments'
import { isInPreview } from '@/domain/onboarding/applications'
import { entitiesQuery, summaryQuery } from '@/web/api/entities'
import { Can, Refused } from '@/web/components/access'
import { Button } from '@/web/components/button'
import { ButtonLink } from '@/web/components/button-link'
import { PageHeader } from '@/web/components/page-header'
import { TabCount, Tabs, TabsContent, TabsList, TabsTrigger } from '@/web/components/tabs'
import { NoPayments } from './no-payments'
import { PaymentsPanel } from './payments-panel'
import { TABS, type PaymentsSearch } from './payments-search'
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

interface PaymentsPageProps {
  entityId: string
  search: PaymentsSearch
  onSearch: (search: PaymentsSearch) => void
}

/** A tab per stage a payment waits in, each with its count, over that tab's payments. */
function PaymentTabs({ entityId, search, onSearch }: PaymentsPageProps) {
  // Critical data, loaded by the entity's layout: the counts are right in the first frame.
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))
  const { tab: shown = 'all', page } = search

  // A new tab starts from its first page. All is the page's own address, so it isn't written there.
  const openTab = (tab: PaymentTab) => onSearch({ tab: tab === 'all' ? undefined : tab })

  return (
    <Tabs value={shown} onValueChange={openTab} className="gap-4">
      <div className="flex items-center justify-between border-b border-line">
        <TabsList aria-label="Payments" className="w-auto border-b-0">
          {TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {TAB_LABEL[tab]} <TabCount count={summary.payments[tab]} />
            </TabsTrigger>
          ))}
        </TabsList>
        <Refused reason="Filters are coming soon.">
          <Button variant="secondary" size="sm">
            <ListFilter aria-hidden="true" className="size-3.5" />
            Filters
          </Button>
        </Refused>
      </div>
      {TABS.map((tab) => (
        <TabsContent key={tab} value={tab}>
          <PaymentsPanel
            entityId={entityId}
            tab={tab}
            label={tableLabel(tab)}
            count={summary.payments[tab]}
            page={page}
            onPage={(next) => onSearch({ ...search, page: next })}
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
