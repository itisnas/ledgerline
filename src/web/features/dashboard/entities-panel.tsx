import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Button } from '@/web/components/button'
import { IconTip } from '@/web/components/icon-tip'
import { Panel } from '@/web/components/panel'
import { NewEntityButton } from '@/web/features/onboarding'
import { EntitiesSkeleton } from './entities-skeleton'
import { EntitiesTable } from './entities-table'
import type { EntityFilter } from './filters'

const HEADING_ID = 'your-entities'

function EntitiesHeader() {
  return (
    <div className="flex min-h-13 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
      <h2 id={HEADING_ID} className="text-section font-semibold">
        Your entities
      </h2>
      <div className="flex items-center gap-2">
        <NewEntityButton variant="secondary" />
        <IconTip label="New sub-accounts are coming soon.">
          <Button disabled focusableWhenDisabled>
            <Plus aria-hidden="true" className="size-4" />
            New sub-account
          </Button>
        </IconTip>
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
