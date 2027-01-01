import { useSuspenseQuery } from '@tanstack/react-query'
import { ENTITY_STATUS, type Entity, type EntityPreview } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { PageHeader } from '@/web/components/page-header'
import { LoadingRegion } from '@/web/components/skeletons'
import { previewQuery } from '../api'
import { SampleAccountsSection } from '../overview/accounts-section'
import { DashboardActions } from '../overview/dashboard-header'
import { RecentCard, RecentGrid } from '../overview/recent-card'
import { PaymentRow } from '../overview/recent-payments'
import { TradeRow } from '../overview/recent-trades'
import { TYPE_LABEL } from '../type-label'
import { ApplicationCard } from './application-card'

/** "Private limited company · In onboarding"; the type is unknown until its section is done. */
function subtitleOf({ type, status }: Entity) {
  const stage = status === ENTITY_STATUS.in_review ? 'In compliance review' : 'In onboarding'

  return type ? `${TYPE_LABEL[type]} · ${stage}` : stage
}

/** Sample rows a recent card shows, so its skeleton stands at their height. */
const SAMPLE_ROWS = 3

/** The dashboard's layout around the sample data; each panel in its skeleton until there is some. */
function PreviewLayout({ entity, preview }: { entity: Entity; preview?: EntityPreview }) {
  const recent = { entityId: entity.id, rows: SAMPLE_ROWS, loading: !preview }

  return (
    <>
      <PageHeader
        title={entity.name}
        badge={<StatusBadge status="Preview" />}
        subtitle={subtitleOf(entity)}
        actions={<DashboardActions entityId={entity.id} />}
      />
      <ApplicationCard entity={entity} loading={!preview} />
      <SampleAccountsSection entityId={entity.id} accounts={preview?.accounts} />
      <RecentGrid>
        <RecentCard {...recent} title="Recent payments" id="recent-payments" viewAll="/entities/$entityId/payments">
          <ul aria-label="Recent payments">
            {preview?.payments.map((payment) => (
              <PaymentRow key={payment.id} payment={payment} />
            ))}
          </ul>
        </RecentCard>
        <RecentCard {...recent} title="Recent trades" id="recent-trades" viewAll="/entities/$entityId/trades">
          <ul aria-label="Recent trades">
            {preview?.trades.map((trade) => (
              <TradeRow key={trade.id} trade={trade} sample />
            ))}
          </ul>
        </RecentCard>
      </RecentGrid>
    </>
  )
}

/**
 * The dashboard of an entity still in onboarding: the real layout, read-only, with sample data (canvas EntityMu). Its
 * preview is critical data, already loaded by the route.
 */
export function PreviewDashboard({ entity }: { entity: Entity }) {
  const { data: preview } = useSuspenseQuery(previewQuery(entity.id))

  return <PreviewLayout entity={entity} preview={preview} />
}

export function PreviewDashboardLoading({ entity }: { entity: Entity }) {
  return (
    <LoadingRegion what="the dashboard">
      <PreviewLayout entity={entity} />
    </LoadingRegion>
  )
}
