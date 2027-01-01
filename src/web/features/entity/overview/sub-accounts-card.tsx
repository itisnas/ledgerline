import { useQueryErrorResetBoundary, useSuspenseQueries } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight, CornerDownRight } from 'lucide-react'
import type { Entity, SubAccount, SubAccountRequest } from '@/contract'
import { REQUEST_SUB_ACCOUNTS } from '@/domain/banking/access'
import { balanceEstimate } from '@/domain/banking/balances'
import { mayHaveSubAccount } from '@/domain/banking/sub-accounts'
import { subAccountRequestsQuery } from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { formatDate, maskedIban, plural } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { times } from '@/web/lib/utils'
import { STATUS_LABEL } from '@/web/lib/status'
import { SUB_ACCOUNT_PURPOSE_LABEL } from '@/web/lib/banking-labels'
import { subAccountsQuery } from '../api'
import { RequestSubAccount } from '../request-sub-account'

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
  const details = ['Sub-account', purpose && SUB_ACCOUNT_PURPOSE_LABEL[purpose], plural(accounts, 'account')].filter(
    (part) => part !== undefined,
  )

  return (
    // The rule between rows is the item's: the link is its only child, so it always counts as the last.
    <li className="h-16 border-b border-line last:border-b-0">
      <Link to="/entities/$entityId" params={{ entityId: id }} className="recent-row h-full">
        <span className="recent-icon rounded-lg bg-primary-tint text-primary-text">
          <CornerDownRight aria-hidden="true" className="size-4" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-table font-semibold">{name}</span>
          <span className="truncate text-caption text-ink-muted">
            {details.join(' · ')} · <span className="font-mono">{maskedIban(iban)}</span>
          </span>
        </span>
        <StatusBadge status={STATUS_LABEL[status]} />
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

/** One asked for: not an entity until compliance approves it, so its row opens nothing and has no balance. */
function RequestRow({ request }: { request: SubAccountRequest }) {
  const { name, purpose, status, requestedAt, rejectionReason } = request

  return (
    // Two lines of reason fit the skeleton row's height, so only a longer one moves what is below.
    <li className="recent-row h-auto min-h-16 py-1.25 hover:bg-transparent">
      <span className="recent-icon rounded-lg">
        <CornerDownRight aria-hidden="true" className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-table font-semibold">{name}</span>
        <span className="text-caption wrap-break-word text-ink-muted">
          Sub-account · {SUB_ACCOUNT_PURPOSE_LABEL[purpose]}
          {rejectionReason && ` · Compliance’s reason: ${rejectionReason}`}
        </span>
      </span>
      <StatusBadge status={STATUS_LABEL[status]} />
      <span className="flex w-50 flex-col items-end">
        <span className="text-caption text-ink-muted">Requested</span>
        <span className="text-table tabular-nums">{formatDate(requestedAt)}</span>
      </span>
      {/* The other rows' chevron, so the columns line up. */}
      <span className="size-4" />
    </li>
  )
}

function SubAccountsList({ entityId }: { entityId: string }) {
  const [{ data: subAccounts }, { data: requests }] = useSuspenseQueries({
    queries: [subAccountsQuery(entityId), subAccountRequestsQuery()],
  })

  return (
    <ul aria-label="Sub-accounts">
      {subAccounts.map((subAccount) => (
        <SubAccountRow key={subAccount.id} subAccount={subAccount} />
      ))}
      {requests
        .filter((request) => request.entityId === entityId)
        .map((request) => (
          <RequestRow key={request.id} request={request} />
        ))}
    </ul>
  )
}

interface SubAccountsCardProps {
  entity: Entity
  /** How many it holds and has asked for, known before they load, so the skeleton has a row for each. */
  count: number
  loading?: boolean
}

/** A parent's child entities, each with its balance estimate, then the ones asked for (canvas EntityDash, Beta). */
export function SubAccountsCard({ entity, count, loading = false }: SubAccountsCardProps) {
  const { reset } = useQueryErrorResetBoundary()
  // The loading view is replaced when the page arrives, and a dialog opened in it would close.
  const parents = !loading && mayHaveSubAccount(entity) ? [entity] : []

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
          <Can do={REQUEST_SUB_ACCOUNTS}>
            <RequestSubAccount parents={parents} variant="secondary" size="sm" />
          </Can>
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
