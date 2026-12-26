import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Archive, ArrowLeftRight, CheckCheck } from 'lucide-react'
import type { AwaitingApproval, Entity, EntityType, Role } from '@/contract'
import { APPROVE_PAYMENTS, BOOK_TRADES, MAKE_PAYMENTS, isInactive } from '@/domain/banking/access'
import { itemsAwaiting } from '@/domain/banking/approvals'
import { isApplication } from '@/domain/onboarding/applications'
import {
  awaitingOf,
  childrenOf,
  parentOf,
  entitiesQuery,
  summaryQuery,
  useCachedEntities,
  useCachedSummary,
} from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { ButtonLink } from '@/web/components/button-link'
import { buttonVariants } from '@/web/components/button-variants'
import { PageHeader } from '@/web/components/page-header'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { formatDate, plural } from '@/web/lib/format'
import { AccountsSection } from './accounts-section'
import { NewPaymentMenu } from './actions'
import { RecentPanels } from './recent-panels'
import { SubAccountsCard } from './sub-accounts-card'

/** How an entity's type reads under its name (canvas EntityDash: "Private limited company"). */
const TYPE_LABEL: Record<EntityType, string> = {
  Company: 'Private limited company',
  'Sole trader': 'Sole trader',
  'Sub-account': 'Sub-account',
  Fintech: 'Fintech',
  Fund: 'Fund',
  LLP: 'Limited liability partnership',
}

type DashboardHeaderProps = { entity: Entity; parent?: Entity; subAccounts: number }

const withArticle = (role: Role) => `${/^[AEIOU]/.test(role) ? 'an' : 'a'} ${role}`

/** "You're an Administrator · (1 child account)"; an inactive entity's role is past. */
function roleLine(entity: Entity, subAccounts: number) {
  const role = `${isInactive(entity) ? 'You were' : 'You’re'} ${withArticle(entity.role)}`

  return subAccounts > 0 ? `${role} · (${plural(subAccounts, 'child account')})` : role
}

/** What the entity is, then your role; a sub-account names its parent, and links to it. */
function Subtitle({ entity, parent, subAccounts }: DashboardHeaderProps) {
  if (parent) {
    return (
      <>
        Sub-account of {/* The header clips its line, so the focus ring is drawn inside it. */}
        <Link
          to="/entities/$entityId"
          params={{ entityId: parent.id }}
          className="link inline-block underline focus-visible:-outline-offset-2"
        >
          {parent.name}
        </Link>
        {` · ${roleLine(entity, subAccounts)}`}
      </>
    )
  }

  const type = entity.type ? `${TYPE_LABEL[entity.type]} · ` : ''

  return `${type}${roleLine(entity, subAccounts)}`
}

const batchesOf = (count: number) => `${count} bulk ${count === 1 ? 'batch' : 'batches'}`

/** What waits, naming only what there is: "3 payments and 1 bulk batch are waiting…" (spec: entity dashboard). */
function waitingLine({ payments, batches }: AwaitingApproval) {
  const parts: string[] = []
  if (payments) parts.push(plural(payments, 'payment'))
  if (batches) parts.push(batchesOf(batches))

  const verb = payments + batches === 1 ? 'is' : 'are'

  return `${parts.join(' and ')} ${verb} waiting for your approval`
}

function ApprovalsBanner({ entityId, awaiting }: { entityId: string; awaiting: AwaitingApproval }) {
  return (
    <div className="brass-banner">
      <CheckCheck aria-hidden="true" className="size-4.5 shrink-0 text-warning" />
      <span className="font-semibold">{waitingLine(awaiting)}</span>
      <Link
        to="/entities/$entityId/approvals"
        params={{ entityId }}
        className={buttonVariants({ variant: 'banner', size: 'sm', className: 'ms-auto' })}
      >
        Review
      </Link>
    </div>
  )
}

/** An inactive entity's notice (spec: inactive entities). Nothing changes once it's inactive, so its last update is when. */
function InactiveBanner({ entity }: { entity: Entity }) {
  return (
    <div className="neutral-banner">
      <Archive aria-hidden="true" className="size-4.5 shrink-0 text-ink-muted" />
      <span>This entity is no longer active. You can view its history.</span>
      <span className="ms-auto text-caption font-medium text-ink-muted">
        Deactivated by Ledgerline on {formatDate(entity.updatedAt)}
      </span>
    </div>
  )
}

function Actions({ entityId }: { entityId: string }) {
  return (
    <div className="flex items-center gap-2">
      <Can do={BOOK_TRADES}>
        <ButtonLink to="/entities/$entityId/trades/new" params={{ entityId }} variant="secondary">
          <ArrowLeftRight aria-hidden="true" className="size-4" />
          New trade
        </ButtonLink>
      </Can>
      <Can do={MAKE_PAYMENTS}>
        <NewPaymentMenu entityId={entityId} />
      </Can>
    </div>
  )
}

/** The header before the entity is known: its title and line as bars. Its actions wait for its role. */
function HeaderSkeleton() {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <SkeletonLine size="page" className="w-52" />
        <SkeletonLine className="w-72" />
      </div>
    </div>
  )
}

function DashboardHeader({ entity, parent, subAccounts }: DashboardHeaderProps) {
  const inactive = isInactive(entity)
  const awaiting = awaitingOf(entity)

  return (
    <>
      {inactive && <InactiveBanner entity={entity} />}
      <PageHeader
        title={entity.name}
        badge={inactive && <StatusBadge status={entity.status} />}
        subtitle={<Subtitle entity={entity} parent={parent} subAccounts={subAccounts} />}
        actions={<Actions entityId={entity.id} />}
      />
      {itemsAwaiting(awaiting) > 0 && (
        <Can do={APPROVE_PAYMENTS} otherwise="hide">
          <ApprovalsBanner entityId={entity.id} awaiting={awaiting} />
        </Can>
      )}
    </>
  )
}

type DashboardBodyProps = {
  entityId: string
  /** Unknown only while the page loads with nothing cached. */
  entity?: Entity
  subAccounts: number
  accounts: number
  loading?: boolean
}

/** Everything under the header, in its skeletons while the page itself is loading. */
function DashboardBody({ entityId, entity, subAccounts, accounts, loading = false }: DashboardBodyProps) {
  return (
    <>
      <AccountsSection entityId={entityId} count={accounts} loading={loading} />
      {entity && subAccounts > 0 && <SubAccountsCard entity={entity} count={subAccounts} loading={loading} />}
      <RecentPanels entityId={entityId} entity={entity} loading={loading} />
    </>
  )
}

/**
 * A live or inactive entity at a glance: what waits for you, its accounts, any sub-accounts, and its latest payments
 * and trades (canvas EntityDash). The entity and its summary are critical data, already loaded by the route; the
 * panels stream in on their own.
 */
export function EntityDashboard({ entityId }: { entityId: string }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))
  const entity = entities.find((candidate) => candidate.id === entityId)

  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  const subAccounts = childrenOf(entities, entityId).length

  return (
    <>
      <DashboardHeader entity={entity} parent={parentOf(entities, entity)} subAccounts={subAccounts} />
      <DashboardBody entityId={entityId} entity={entity} subAccounts={subAccounts} accounts={summary.accounts} />
    </>
  )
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
  // An application has no dashboard; the loader is about to say so, so draw it as not yet known.
  const entity = cached && !isApplication(cached) ? cached : undefined
  const summary = useCachedSummary(entityId)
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
        accounts={summary?.accounts ?? USUAL_ACCOUNTS}
        loading
      />
    </LoadingRegion>
  )
}
