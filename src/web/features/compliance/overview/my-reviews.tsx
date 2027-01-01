import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { reviewsOf } from '@/domain/compliance/queue'
import { meQuery } from '@/web/api/session'
import { RiskBadge, StatusBadge } from '@/web/components/badges'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { cn } from '@/web/lib/utils'
import { queueQuery } from '../api'
import { QUEUE_STATUS_LABEL } from '../queue-copy'
import { CardHeader, CaseName, CaseTile, CaseTime, ListHead, ListSkeleton, ScrollList } from './case-list'
import { ENTITY_KIND_LABEL } from '@/web/lib/answer-labels'

// Every column and a 134px name need 900px; a narrower card lets Type go, and the rest need 684px.
const MY_GRID =
  'grid-cols-[32px_minmax(0,1fr)_200px_104px_168px_150px] @max-[900px]:grid-cols-[32px_minmax(0,1fr)_104px_168px_150px]'

const MY_TYPE_HIDDEN = '@max-[900px]:hidden'
const MY_HEADING = 'my-reviews'

function MyReviewsList() {
  const me = useSuspenseQuery(meQuery()).data
  const mine = reviewsOf(useSuspenseQuery(queueQuery()).data, me.id)

  if (!mine.length) return <PanelEmpty title="Nothing is assigned to you." />

  return (
    <ScrollList label="My reviews" minWidth="min-w-171">
      <ListHead
        grid={MY_GRID}
        columns={[
          { name: 'Application' },
          { name: 'Type', className: MY_TYPE_HIDDEN },
          { name: 'Risk' },
          { name: 'Time in queue' },
          { name: 'Status' },
        ]}
      />
      <ul aria-label="My reviews">
        {mine.map((item) => (
          <li key={item.id} className={cn('list-row', MY_GRID)}>
            <CaseTile name={item.entityName} />
            <CaseName item={item} />
            <span className={cn('truncate text-table', MY_TYPE_HIDDEN)}>
              {item.kind && ENTITY_KIND_LABEL[item.kind]}
            </span>
            <span>
              <RiskBadge risk={item.risk} />
            </span>
            <CaseTime item={item} />
            <span>
              <StatusBadge status={QUEUE_STATUS_LABEL[item.status]} />
            </span>
          </li>
        ))}
      </ul>
    </ScrollList>
  )
}

export function MyReviews() {
  const { reset } = useQueryErrorResetBoundary()
  const me = useSuspenseQuery(meQuery()).data
  const { data } = useQuery(queueQuery())
  const header = (
    <CardHeader id={MY_HEADING} title="My reviews" count={data && reviewsOf(data, me.id).length}>
      <Link to="/compliance/applications" search={{ tab: 'mine' }} className="link text-table">
        View all
      </Link>
    </CardHeader>
  )

  return (
    <Panel
      labelledBy={MY_HEADING}
      header={header}
      skeleton={<ListSkeleton grid={MY_GRID} />}
      what="your reviews"
      onRetry={reset}
    >
      <MyReviewsList />
    </Panel>
  )
}
