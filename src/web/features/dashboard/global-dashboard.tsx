import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { entitiesQuery } from '@/web/api/entities'
import { meQuery } from '@/web/api/session'
import { PageHeader } from '@/web/components/page-header'
import { formatDateTime } from '@/web/lib/format'
import { firstName } from '@/domain/names'
import { ActivityPanel } from './activity-panel'
import { EntitiesPanel } from './entities-panel'
import type { EntityFilter } from './filters'
import { StatCards } from './stat-cards'

function Greeting() {
  const { data: me } = useSuspenseQuery(meQuery())
  const { data: entities, dataUpdatedAt } = useQuery(entitiesQuery())
  // The subtitle is one line that never wraps, so "Last updated" arriving later shifts nothing.
  const lastUpdated = entities ? ` Last updated ${formatDateTime(dataUpdatedAt)}.` : ''
  const subtitle = `Here’s where things stand across your entities.${lastUpdated}`

  return <PageHeader title={`Hello, ${firstName(me.name)}.`} subtitle={subtitle} />
}

export function GlobalDashboard() {
  const [filter, setFilter] = useState<EntityFilter | null>(null)

  return (
    <>
      <Greeting />
      <StatCards filter={filter} onFilter={setFilter} />
      {/* Under 1280px the entities table needs the full width, so the activity moves under it. */}
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start gap-4 max-xl:grid-cols-1">
        <EntitiesPanel filter={filter} />
        <ActivityPanel />
      </div>
    </>
  )
}
