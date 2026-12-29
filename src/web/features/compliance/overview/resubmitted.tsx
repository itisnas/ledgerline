import { useQuery, useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { resubmitted } from '@/domain/compliance/queue'
import { meQuery } from '@/web/api/session'
import { ToneBadge } from '@/web/components/badges'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { formatDateTime } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { queueQuery } from '../api'
import { fieldsChanged } from '../changes-copy'
import { ReviewerAvatar } from '../reviewer-avatar'
import { CardHeader, CaseName, CaseTile, ListHead, ListSkeleton, ScrollList } from './case-list'

// Every column and a 122px name need 768px; a narrower card lets the date go, and the rest need 552px.
const RESUBMITTED_GRID =
  'grid-cols-[32px_minmax(0,1fr)_200px_150px_168px] @max-[768px]:grid-cols-[32px_minmax(0,1fr)_150px_168px]'

const RESUBMITTED_DATE_HIDDEN = '@max-[768px]:hidden'
const RESUBMITTED_HEADING = 'resubmitted'

function ResubmittedList() {
  const me = useSuspenseQuery(meQuery()).data
  const cases = resubmitted(useSuspenseQuery(queueQuery()).data)

  if (!cases.length) return <PanelEmpty title="No application has come back from its client." />

  return (
    <ScrollList label="Recently resubmitted" minWidth="min-w-138">
      <ListHead
        grid={RESUBMITTED_GRID}
        columns={[
          { name: 'Application' },
          { name: 'Resubmitted', className: RESUBMITTED_DATE_HIDDEN },
          { name: 'Changes' },
          { name: 'Reviewer' },
        ]}
      />
      <ul aria-label="Recently resubmitted">
        {cases.map((item) => (
          <li key={item.id} className={cn('list-row', RESUBMITTED_GRID)}>
            <CaseTile name={item.entityName} />
            <CaseName item={item} />
            <span className={cn('truncate text-table', RESUBMITTED_DATE_HIDDEN)}>
              {item.resubmittedAt && formatDateTime(item.resubmittedAt)}
            </span>
            <span>
              <ToneBadge tone="info">{fieldsChanged(item.changedFields)}</ToneBadge>
            </span>
            <span className="flex min-w-0 items-center gap-2">
              {item.reviewer && <ReviewerAvatar reviewer={item.reviewer} you={me.id} />}
              <span className="truncate text-table">{item.reviewer?.name}</span>
            </span>
          </li>
        ))}
      </ul>
    </ScrollList>
  )
}

export function Resubmitted() {
  const { reset } = useQueryErrorResetBoundary()
  const { data } = useQuery(queueQuery())
  const header = (
    <CardHeader id={RESUBMITTED_HEADING} title="Recently resubmitted" count={data && resubmitted(data).length}>
      <span className="text-caption text-ink-muted">
        Resubmissions return to their reviewer, with the changed fields marked.
      </span>
    </CardHeader>
  )

  return (
    <Panel
      labelledBy={RESUBMITTED_HEADING}
      header={header}
      skeleton={<ListSkeleton grid={RESUBMITTED_GRID} />}
      what="resubmissions"
      onRetry={reset}
    >
      <ResubmittedList />
    </Panel>
  )
}
