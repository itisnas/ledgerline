import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  CheckCheck,
  ChevronDown,
  Layers,
  Plus,
  type LucideIcon,
} from 'lucide-react'
import type { AwaitingApproval, Entity, EntityType, Role } from '@/contract'
import { itemsAwaiting } from '@/domain/banking/approvals'
import { isApplication } from '@/domain/onboarding/applications'
import { awaitingOf, entitiesQuery, summaryQuery, useCachedEntity, useCachedSummary } from '@/web/api/entities'
import { buttonVariants } from '@/web/components/button-variants'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { PageHeader } from '@/web/components/page-header'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { plural } from '@/web/lib/format'
import { AccountsSection } from './accounts-section'
import { RecentPanels } from './recent-panels'

/** How an entity's type reads under its name (canvas EntityDash: "Private limited company"). */
const TYPE_LABEL: Record<EntityType, string> = {
  Company: 'Private limited company',
  'Sub-account': 'Sub-account',
  Fintech: 'Fintech',
  Fund: 'Fund',
  LLP: 'Limited liability partnership',
}

const withArticle = (role: Role) => `${/^[AEIOU]/.test(role) ? 'an' : 'a'} ${role}`

function subtitleOf(entity: Entity) {
  const you = `You’re ${withArticle(entity.role)}`

  return entity.type ? `${TYPE_LABEL[entity.type]} · ${you}` : you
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
        to="/e/$entityId/approvals"
        params={{ entityId }}
        className={buttonVariants({ variant: 'banner', size: 'sm', className: 'ms-auto' })}
      >
        Review
      </Link>
    </div>
  )
}

type PaymentKindItem = { title: string; caption: string; icon: LucideIcon }

function MenuEntry({ title, caption, icon: Icon }: PaymentKindItem) {
  return (
    <>
      <Icon aria-hidden="true" className="size-4" />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-caption text-ink-muted">{caption}</span>
      </span>
    </>
  )
}

function NewPaymentMenu({ entityId }: { entityId: string }) {
  const params = { entityId }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: 'primary' })}>
        <Plus aria-hidden="true" className="size-4" />
        New payment
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-65 p-1.5">
        <DropdownMenuItem className="min-h-12" render={<Link to="/e/$entityId/payments/new" params={params} />}>
          <MenuEntry title="Single payment" caption="One payee, any currency" icon={ArrowUpRight} />
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-12" render={<Link to="/e/$entityId/payments/bulk" params={params} />}>
          <MenuEntry title="Bulk payment" caption="Upload a CSV of many payments" icon={Layers} />
        </DropdownMenuItem>
        {/* ponytail: disabled until internal transfers arrive in slice 4.5. */}
        <DropdownMenuItem className="min-h-12" disabled>
          <MenuEntry title="Internal transfer" caption="Between your own accounts, instant" icon={ArrowUpDown} />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Actions({ entityId }: { entityId: string }) {
  return (
    <div className="flex items-center gap-2">
      <Link to="/e/$entityId/trades/new" params={{ entityId }} className={buttonVariants({ variant: 'secondary' })}>
        <ArrowLeftRight aria-hidden="true" className="size-4" />
        New trade
      </Link>
      <NewPaymentMenu entityId={entityId} />
    </div>
  )
}

/**
 * A live entity at a glance: what waits for you, its accounts, and its latest payments and trades (canvas EntityDash).
 * The entity and its summary are critical data, already loaded by the route; the panels stream in on their own.
 */
export function EntityDashboard({ entityId }: { entityId: string }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const { data: summary } = useSuspenseQuery(summaryQuery(entityId))
  const entity = entities.find((candidate) => candidate.id === entityId)

  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  const awaiting = awaitingOf(entity)

  return (
    <>
      <PageHeader title={entity.name} subtitle={subtitleOf(entity)} actions={<Actions entityId={entityId} />} />
      {itemsAwaiting(awaiting) > 0 && <ApprovalsBanner entityId={entityId} awaiting={awaiting} />}
      <AccountsSection entityId={entityId} count={summary.accounts} />
      <RecentPanels entityId={entityId} entityName={entity.name} />
    </>
  )
}

/** Accounts a newly live entity opens with, the most a skeleton can guess before the summary says. */
const USUAL_ACCOUNTS = 3

/** The header before the entity is known: its title and line as bars, its actions as they will be. */
function HeaderSkeleton({ entityId }: { entityId: string }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <SkeletonLine size="page" className="w-52" />
        <SkeletonLine className="w-72" />
      </div>
      <Actions entityId={entityId} />
    </div>
  )
}

/**
 * The dashboard while its entity and summary load, on a refresh or a first visit: the header, the accounts row and
 * both recent cards, each panel in its skeleton. Whatever is already known draws as it will be: the entity's name,
 * the approvals banner and the number of accounts.
 */
export function DashboardLoading({ entityId }: { entityId: string }) {
  const cached = useCachedEntity(entityId)
  // An application has no dashboard; the loader is about to say so, so draw it as not yet known.
  const entity = cached && !isApplication(cached) ? cached : undefined
  const summary = useCachedSummary(entityId)
  const awaiting = entity && awaitingOf(entity)

  return (
    <LoadingRegion what="the dashboard">
      {entity ? (
        <PageHeader title={entity.name} subtitle={subtitleOf(entity)} actions={<Actions entityId={entityId} />} />
      ) : (
        <HeaderSkeleton entityId={entityId} />
      )}
      {awaiting && itemsAwaiting(awaiting) > 0 && <ApprovalsBanner entityId={entityId} awaiting={awaiting} />}
      <AccountsSection entityId={entityId} count={summary?.accounts ?? USUAL_ACCOUNTS} loading />
      <RecentPanels entityId={entityId} entityName={entity?.name ?? ''} loading />
    </LoadingRegion>
  )
}
