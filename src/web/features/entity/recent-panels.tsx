import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import type { Payment, Trade } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { buttonVariants } from '@/web/components/button-variants'
import { Money } from '@/web/components/money'
import { Panel, PanelEmpty, Skeleton } from '@/web/components/panel'
import { formatDateTime } from '@/web/lib/format'
import { formatRate } from '@/web/lib/money'
import { times } from '@/web/lib/utils'
import { paymentsQuery, tradesQuery } from './api'

/** The dashboard shows the latest few; "View all" has the rest. */
const RECENT = 5

/** A recent row while it loads: the icon, two lines, the badge and the amount, at the row's own size. */
function RecentSkeleton() {
  return (
    <div aria-hidden="true">
      {times(RECENT).map((row) => (
        <div key={row} className="recent-row">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-2.5 w-32" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </div>
  )
}

type RecentCardProps = {
  title: string
  /** The heading's id, which names the card. */
  id: string
  viewAll: '/e/$entityId/payments' | '/e/$entityId/trades'
  entityId: string
  loading: boolean
  children: React.ReactNode
}

function RecentCard({ title, id, viewAll, entityId, loading, children }: RecentCardProps) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      labelledBy={id}
      header={
        <div className="card-header">
          <h2 id={id} className="text-card-title font-semibold">
            {title}
          </h2>
          <Link to={viewAll} params={{ entityId }} className={buttonVariants({ variant: 'tertiary' })}>
            View all
          </Link>
        </div>
      }
      loading={loading}
      skeleton={<RecentSkeleton />}
      what={title.toLowerCase()}
      onRetry={reset}
    >
      {children}
    </Panel>
  )
}

function PaymentRow({ payment }: { payment: Payment }) {
  return (
    <li className="recent-row">
      <span className="recent-icon">
        <ArrowUpRight aria-hidden="true" className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-table font-medium">{payment.payee}</span>
        <span className="text-caption text-ink-muted">Last updated {formatDateTime(payment.updatedAt)}</span>
      </div>
      <StatusBadge status={payment.status} />
      <Money amount={payment.amount} currency={payment.currency} className="w-32 justify-end text-table" />
    </li>
  )
}

function RecentPaymentsList({ entityId, entityName }: { entityId: string; entityName: string }) {
  const { data: payments } = useSuspenseQuery(paymentsQuery(entityId))

  if (!payments.length) {
    return (
      <PanelEmpty
        title="No payments yet"
        className="h-75"
        action={
          <Link
            to="/e/$entityId/payments/new"
            params={{ entityId }}
            className={buttonVariants({ variant: 'primary', size: 'sm' })}
          >
            New payment
          </Link>
        }
      >
        Payments you send from {entityName} will appear here.
      </PanelEmpty>
    )
  }

  return (
    <ul aria-label="Recent payments">
      {payments.slice(0, RECENT).map((payment) => (
        <PaymentRow key={payment.id} payment={payment} />
      ))}
    </ul>
  )
}

function TradeRow({ trade }: { trade: Trade }) {
  return (
    <li className="recent-row">
      <span className="recent-icon bg-primary-tint text-primary-text">
        <ArrowLeftRight aria-hidden="true" className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-table font-medium">
          Sell {trade.sell} • Buy {trade.buy}
        </span>
        <span className="text-caption text-ink-muted">Rate {formatRate(trade.rate, trade.buy)}</span>
      </div>
      <StatusBadge status={trade.status} />
      <Money amount={trade.bought} currency={trade.buy} className="w-35 justify-end text-table" />
    </li>
  )
}

function RecentTradesList({ entityId }: { entityId: string }) {
  const { data: trades } = useSuspenseQuery(tradesQuery(entityId))

  if (!trades.length) {
    return (
      <PanelEmpty
        title="No trades yet"
        className="h-75"
        action={
          <Link
            to="/e/$entityId/trades/new"
            params={{ entityId }}
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            New trade
          </Link>
        }
      >
        Convert between currencies at a fixed rate. Quotes last 2 minutes.
      </PanelEmpty>
    )
  }

  return (
    <ul aria-label="Recent trades">
      {trades.slice(0, RECENT).map((trade) => (
        <TradeRow key={trade.id} trade={trade} />
      ))}
    </ul>
  )
}

type RecentPanelsProps = {
  entityId: string
  entityName: string
  /** Both cards in their skeletons, with nothing asked for: the page itself is still loading. */
  loading?: boolean
}

// ponytail: rows are read-only; a payment row opens its side sheet from slice 5.3.
/** Recent payments and recent trades, side by side, each streaming in on its own (canvas EntityDash). */
export function RecentPanels({ entityId, entityName, loading = false }: RecentPanelsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <RecentCard
        title="Recent payments"
        id="recent-payments"
        viewAll="/e/$entityId/payments"
        entityId={entityId}
        loading={loading}
      >
        <RecentPaymentsList entityId={entityId} entityName={entityName} />
      </RecentCard>
      <RecentCard
        title="Recent trades"
        id="recent-trades"
        viewAll="/e/$entityId/trades"
        entityId={entityId}
        loading={loading}
      >
        <RecentTradesList entityId={entityId} />
      </RecentCard>
    </div>
  )
}
