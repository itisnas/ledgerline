import { useSuspenseQueries } from '@tanstack/react-query'
import type { Entity } from '@/contract'
import { childrenOf, entitiesQuery, subAccountRequestsQuery } from '@/web/api/entities'
import { PanelEmpty } from '@/web/components/panel-empty'
import { NewEntityButton } from '@/web/features/onboarding'
import { ParentRows, TableHead } from './entity-rows'
import { matches, type EntityFilter } from './filters'

interface EntitiesTableProps {
  /** The id of the heading that names the table. */
  labelledBy: string
  filter?: EntityFilter
}

export function EntitiesTable({ labelledBy, filter }: EntitiesTableProps) {
  const [{ data: entities }, { data: requests }] = useSuspenseQueries({
    queries: [entitiesQuery(), subAccountRequestsQuery()],
  })
  if (entities.length === 0) {
    return (
      <PanelEmpty title="No entities yet" action={<NewEntityButton variant="primary" />}>
        Entities you add will appear here.
      </PanelEmpty>
    )
  }

  // Every row stays in the table and a filter only collapses the others, so the columns, which
  // fit their content, keep their widths and nothing jumps sideways.
  const isShown = (entity: Entity) => !filter || matches(entity, filter)
  const shownCount = entities.filter(isShown).length
  const topLevel = entities.filter((entity) => !entity.parentId)

  return (
    <>
      <p role="status" className="sr-only">
        {filter && `Showing ${shownCount} of ${entities.length} entities`}
      </p>
      <div
        role="region"
        aria-label="Your entities table"
        tabIndex={0}
        className="scroll-region table-area entities-scroll"
      >
        <table aria-labelledby={labelledBy} className="entities-table">
          <TableHead />
          <tbody>
            {topLevel.map((entity) => (
              <ParentRows
                key={entity.id}
                entity={entity}
                childAccounts={childrenOf(entities, entity.id)}
                requests={requests.filter((request) => request.entityId === entity.id)}
                isShown={isShown}
                requestsShown={!filter}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
