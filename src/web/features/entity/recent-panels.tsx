import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import type { Entity, Payment, Trade } from '@/contract'
import { Can } from '@/web/components/access'
import { StatusBadge } from '@/web/components/badges'
import { ButtonLink } from '@/web/components/button-link'
import { buttonVariants } from '@/web/components/button-variants'
import { Money } from '@/web/components/money'
import { Panel, PanelEmpty, Skeleton } from '@/web/components/panel'
import { formatDateTime } from '@/web/lib/format'
import { formatRate } from '@/web/lib/money'
import { times } from '@/web/lib/utils'
import { paymentsQuery, tradesQuery } from './api'
import { BOOK_TRADES, MAKE_PAYMENTS } from '@/domain/banking/access'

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
  viewAll: '/entities/$entityId/payments' | '/entities/$entityId/trades'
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

/** A payment slip, its arrow in brass (canvas EntityDash, Theta). */
function PaymentIllustration() {
  return (
    <svg width="112" height="76" viewBox="0 0 112 76" fill="none" aria-hidden="true">
      <rect x="10" y="8" width="92" height="60" rx="6" stroke="var(--primary-text)" strokeWidth="1.5" />
      <path
        d="M22 24h40M22 34h30M22 44h36"
        stroke="var(--primary-text)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".45"
      />
      <path
        d="M74 46l10-10m0 0h-7m7 0v7"
        stroke="var(--brass)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function RecentPaymentsList({ entity }: { entity: Entity }) {
  const { data: payments } = useSuspenseQuery(paymentsQuery(entity.id))

  if (!payments.length) {
    return (
      <PanelEmpty
        title="No payments yet"
        illustration={<PaymentIllustration />}
        className="min-h-75"
        action={
          <Can do={MAKE_PAYMENTS}>
            <ButtonLink
              to="/entities/$entityId/payments/new"
              params={{ entityId: entity.id }}
              variant="primary"
              size="sm"
            >
              New payment
            </ButtonLink>
          </Can>
        }
      >
        Payments you send from {entity.name} will appear here.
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

/** Two currencies, one turning into the other (canvas EntityDash, Theta). */
function TradeIllustration() {
  return (
    <svg width="112" height="76" viewBox="0 0 112 76" fill="none" aria-hidden="true">
      <circle cx="40" cy="38" r="22" stroke="var(--primary-text)" strokeWidth="1.5" />
      <circle cx="72" cy="38" r="22" stroke="var(--primary-text)" strokeWidth="1.5" opacity=".45" />
      <path
        d="M50 38h12m0 0-4-4m4 4-4 4"
        stroke="var(--brass)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function RecentTradesList({ entity }: { entity: Entity }) {
  const { data: trades } = useSuspenseQuery(tradesQuery(entity.id))

  if (!trades.length) {
    return (
      <PanelEmpty
        title="No trades yet"
        illustration={<TradeIllustration />}
        className="min-h-75"
        action={
          <Can do={BOOK_TRADES}>
            <ButtonLink
              to="/entities/$entityId/trades/new"
              params={{ entityId: entity.id }}
              variant="secondary"
              size="sm"
            >
              New trade
            </ButtonLink>
          </Can>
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
  /** Unknown only while the page loads with nothing cached, when the cards are in their skeletons. */
  entity?: Entity
  /** Both cards in their skeletons, with nothing asked for: the page itself is still loading. */
  loading?: boolean
}

// ponytail: rows are read-only; a payment row opens its side sheet from slice 5.3.
/** Recent payments and recent trades, side by side, each streaming in on its own (canvas EntityDash). */
export function RecentPanels({ entityId, entity, loading = false }: RecentPanelsProps) {
  return (
    // One above the other under 1280px, where side by side a row's payee and its "Last updated" line no longer fit.
    <div className="grid grid-cols-2 gap-4 max-xl:grid-cols-1">
      <RecentCard
        title="Recent payments"
        id="recent-payments"
        viewAll="/entities/$entityId/payments"
        entityId={entityId}
        loading={loading}
      >
        {entity && <RecentPaymentsList entity={entity} />}
      </RecentCard>
      <RecentCard
        title="Recent trades"
        id="recent-trades"
        viewAll="/entities/$entityId/trades"
        entityId={entityId}
        loading={loading}
      >
        {entity && <RecentTradesList entity={entity} />}
      </RecentCard>
    </div>
  )
}
