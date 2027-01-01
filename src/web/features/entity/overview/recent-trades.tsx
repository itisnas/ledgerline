import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowLeftRight } from 'lucide-react'
import type { Entity, SampleTrade } from '@/contract'
import { BOOK_TRADES } from '@/domain/banking/access'
import { Can } from '@/web/components/access'
import { StatusBadge, Tag } from '@/web/components/badges'
import { ButtonLink } from '@/web/components/button-link'
import { Money } from '@/web/components/money'
import { PanelEmpty } from '@/web/components/panel-empty'
import { formatRate } from '@/web/lib/money'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '@/web/lib/status'
import { RECENT, tradesQuery } from '../api'

/** A trade, or a preview's sample of one. */
export function TradeRow({ trade, sample = false }: { trade: SampleTrade; sample?: boolean }) {
  return (
    <li className={cn('recent-row', sample && 'text-ink-muted')}>
      <span className="recent-icon bg-primary-tint text-primary-text">
        <ArrowLeftRight aria-hidden="true" className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-table font-medium">
            Sell {trade.sell} • Buy {trade.buy}
          </span>
          {sample && <Tag>Sample</Tag>}
        </span>
        <span className="text-caption text-ink-muted">Rate {formatRate(trade.rate, trade.buy)}</span>
      </div>
      <StatusBadge status={STATUS_LABEL[trade.status]} />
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

export function RecentTradesList({ entity }: { entity: Entity }) {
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
