import { useSuspenseQuery } from '@tanstack/react-query'
import type { Entity } from '@/contract'
import { isApplication, isInPreview } from '@/domain/onboarding/applications'
import {
  childrenOf,
  parentOf,
  entitiesQuery,
  summaryQuery,
  useCachedEntities,
  useCachedSummary,
} from '@/web/api/entities'
import { LoadingRegion } from '@/web/components/skeletons'
import { PreviewDashboard, PreviewDashboardLoading } from '../preview/preview-dashboard'
import { AccountsSection } from './accounts-section'
import { DashboardHeader, HeaderSkeleton } from './dashboard-header'
import { RecentPanels } from './recent-panels'
import { SubAccountsCard } from './sub-accounts-card'

interface DashboardBodyProps {
  entityId: string
  /** Unknown only while the page loads with nothing cached. */
  entity?: Entity
  subAccounts: number
  /** Sub-accounts asked for, in review or rejected. */
  requested: number
  accounts: number
  loading?: boolean
}

/** Everything under the header, in its skeletons while the page itself is loading. */
function DashboardBody({ entityId, entity, subAccounts, requested, accounts, loading = false }: DashboardBodyProps) {
  return (
    <>
      <AccountsSection entityId={entityId} count={accounts} loading={loading} />
      {entity && subAccounts > 0 && (
        <SubAccountsCard entity={entity} count={subAccounts + requested} loading={loading} />
      )}
      <RecentPanels entityId={entityId} entity={entity} loading={loading} />
    </>
  )
}

/**
 * A live or inactive entity at a glance: what waits for you, its accounts, any sub-accounts, and its latest payments
 * and trades (canvas EntityDash). The entity and its summary are critical data, already loaded by the route; the
 * panels stream in on their own.
 */
function BankingDashboard({ entity }: { entity: Entity }) {
  const entityId = entity.id
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))
  const subAccounts = childrenOf(entities, entityId).length

  return (
    <>
      <DashboardHeader entity={entity} parent={parentOf(entities, entity)} subAccounts={subAccounts} />
      <DashboardBody
        entityId={entityId}
        entity={entity}
        subAccounts={subAccounts}
        requested={summary.subAccountRequests}
        accounts={summary.accounts}
      />
    </>
  )
}

/** An entity's dashboard: its banking, or a preview of it while it's still in onboarding. */
export function EntityDashboard({ entityId }: { entityId: string }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  return isInPreview(entity) ? <PreviewDashboard entity={entity} /> : <BankingDashboard entity={entity} />
}

/** Accounts a newly live entity opens with, the most a skeleton can guess before the summary says. */
const USUAL_ACCOUNTS = 3

/**
 * The dashboard while its entity and summary load, on a refresh or a first visit, each panel in its skeleton.
 * Whatever is already known draws as it will be: the header and its banners, the number of accounts, the sub-accounts.
 */
export function DashboardLoading({ entityId }: { entityId: string }) {
  const entities = useCachedEntities() ?? []
  const cached = entities.find((candidate) => candidate.id === entityId)
  // A rejected application has no dashboard; the loader is about to say so, so draw it as not yet known.
  const entity = cached && !isApplication(cached) ? cached : undefined
  const summary = useCachedSummary(entityId)
  if (cached && isInPreview(cached)) return <PreviewDashboardLoading entity={cached} />

  const subAccounts = childrenOf(entities, entityId).length

  return (
    <LoadingRegion what="the dashboard">
      {entity ? (
        <DashboardHeader entity={entity} parent={parentOf(entities, entity)} subAccounts={subAccounts} />
      ) : (
        <HeaderSkeleton />
      )}
      <DashboardBody
        entityId={entityId}
        entity={entity}
        subAccounts={subAccounts}
        requested={summary?.subAccountRequests ?? 0}
        accounts={summary?.accounts ?? USUAL_ACCOUNTS}
        loading
      />
    </LoadingRegion>
  )
}
