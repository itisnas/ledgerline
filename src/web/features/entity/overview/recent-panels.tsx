import type { Entity } from '@/contract'
import { RecentCard, RecentGrid } from './recent-card'
import { RecentPaymentsList } from './recent-payments'
import { RecentTradesList } from './recent-trades'

interface RecentPanelsProps {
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
    <RecentGrid>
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
    </RecentGrid>
  )
}
