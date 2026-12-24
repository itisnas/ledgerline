import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight, CornerDownRight, Plus } from 'lucide-react'
import type { Entity, SubAccount } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { actionsHidden, whyNot } from '@/domain/banking/permissions'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { Panel, Skeleton } from '@/web/components/panel'
import { WhyDisabled } from '@/web/components/why-disabled'
import { maskedIban, plural } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { times } from '@/web/lib/utils'
import { subAccountsQuery } from './api'

/** A sub-account's row while it loads, at the row's own height. */
function SubAccountsSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden="true">
      {times(count).map((row) => (
        <div key={row} className="recent-row h-16">
          <Skeleton className="size-8 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-2.5 w-72" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-6 w-40" />
        </div>
      ))}
    </div>
  )
}

function SubAccountRow({ subAccount }: { subAccount: SubAccount }) {
  const { id, name, status, purpose, accounts, iban, balances } = subAccount
  const details = ['Sub-account', purpose, plural(accounts, 'account')].filter((part) => part !== undefined)

  return (
    <li>
      <Link to="/entities/$entityId" params={{ entityId: id }} className="recent-row h-16">
        <span className="recent-icon rounded-lg bg-primary-tint text-primary-text">
          <CornerDownRight aria-hidden="true" className="size-4" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-table font-semibold">{name}</span>
          <span className="truncate text-caption text-ink-muted">
            {details.join(' · ')} · <span className="font-mono">{maskedIban(iban)}</span>
          </span>
        </span>
        <StatusBadge status={status} />
        <span className="flex w-50 flex-col items-end">
          <span className="text-caption text-ink-muted">Balance estimate</span>
          <span className="text-table font-semibold tabular-nums">
            {formatAmount(balanceEstimate(balances, 'GBP'), 'GBP')} GBP
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 text-ink-muted" />
      </Link>
    </li>
  )
}

function SubAccountsList({ entityId }: { entityId: string }) {
  const { data: subAccounts } = useSuspenseQuery(subAccountsQuery(entityId))

  return (
    <ul aria-label="Sub-accounts">
      {subAccounts.map((subAccount) => (
        <SubAccountRow key={subAccount.id} subAccount={subAccount} />
      ))}
    </ul>
  )
}

function NewSubAccount({ entity }: { entity: Entity }) {
  if (actionsHidden(entity)) return null

  // ponytail: the request dialog arrives in slice 4.9; until then it says so, as Explore banking did before 4.6.
  const reason = whyNot(entity.role, 'request sub-accounts') ?? 'New sub-accounts arrive in slice 4.9.'

  return (
    <WhyDisabled reason={reason}>
      <Button variant="secondary" size="sm" disabled focusableWhenDisabled>
        <Plus aria-hidden="true" className="size-4" />
        New sub-account
      </Button>
    </WhyDisabled>
  )
}

type SubAccountsCardProps = {
  entity: Entity
  /** How many it holds, known from the entity list, so the skeleton has a row for each. */
  count: number
  loading?: boolean
}

/** A parent entity's child entities, each with its balance estimate (canvas EntityDash, Beta). */
export function SubAccountsCard({ entity, count, loading = false }: SubAccountsCardProps) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      labelledBy="sub-accounts"
      header={
        <div className="card-header">
          <div className="flex flex-col">
            <h2 id="sub-accounts" className="text-card-title font-semibold">
              Sub-accounts
            </h2>
            <span className="text-caption text-ink-muted">Child entities {entity.name} holds money for</span>
          </div>
          <NewSubAccount entity={entity} />
        </div>
      }
      loading={loading}
      skeleton={<SubAccountsSkeleton count={count} />}
      what="sub-accounts"
      onRetry={reset}
    >
      <SubAccountsList entityId={entity.id} />
    </Panel>
  )
}
