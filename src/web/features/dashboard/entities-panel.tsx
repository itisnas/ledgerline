import { useQuery, useQueryErrorResetBoundary } from '@tanstack/react-query'
import { mayHaveSubAccount } from '@/domain/banking/sub-accounts'
import { entitiesQuery } from '@/web/api/entities'
import { Refused } from '@/web/components/access'
import { Panel } from '@/web/components/panel'
import { RequestSubAccount } from '@/web/features/entity'
import { NewEntityButton } from '@/web/features/onboarding'
import { EntitiesSkeleton } from './entities-skeleton'
import { EntitiesTable } from './entities-table'
import type { EntityFilter } from './filters'

const HEADING_ID = 'your-entities'

/** Disabled until the entities arrive, then with a reason if they never do or none of them can be a parent. */
function NewSubAccount() {
  const { data: entities, isPending, isError } = useQuery(entitiesQuery())
  const parents = entities?.filter(mayHaveSubAccount) ?? []
  const button = <RequestSubAccount parents={parents} />

  if (isPending || parents.length > 0) return button

  const reason =
    isError && !entities ? 'We couldn’t load your entities.' : 'You need to be an Administrator of a live entity.'

  return <Refused reason={reason}>{button}</Refused>
}

function EntitiesHeader() {
  return (
    <div className="flex min-h-13 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
      <h2 id={HEADING_ID} className="text-section font-semibold">
        Your entities
      </h2>
      <div className="flex items-center gap-2">
        <NewEntityButton variant="secondary" />
        <NewSubAccount />
      </div>
    </div>
  )
}

/** The table, narrowed to the pressed stat card's entities when `filter` is set. */
export function EntitiesPanel({ filter }: { filter?: EntityFilter }) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      labelledBy={HEADING_ID}
      header={<EntitiesHeader />}
      skeleton={<EntitiesSkeleton />}
      what="your entities"
      onRetry={reset}
    >
      <EntitiesTable labelledBy={HEADING_ID} filter={filter} />
    </Panel>
  )
}
