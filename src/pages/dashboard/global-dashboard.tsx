import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { entitiesQuery } from '@/api/entities'
import { meQuery } from '@/api/session'
import { PageHeader } from '@/components/page-header'
import { formatDateTime } from '@/lib/format'
import { ActivityPanel } from './activity-panel'
import { EntitiesPanel } from './entities-panel'
import type { EntityFilter } from './filters'
import { StatCards } from './stat-cards'

export function GlobalDashboard() {
  const [filter, setFilter] = useState<EntityFilter | null>(null)
  return (
    <>
      <Greeting />
      <StatCards filter={filter} onFilter={setFilter} />
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start gap-4">
        <EntitiesPanel filter={filter} />
        <ActivityPanel />
      </div>
    </>
  )
}

function Greeting() {
  const { data: me } = useSuspenseQuery(meQuery())
  const { data: entities, dataUpdatedAt } = useQuery(entitiesQuery())
  const firstName = me.name.split(' ')[0]
  // The subtitle is one line that never wraps, so "Last updated" arriving later shifts nothing.
  const lastUpdated = entities ? ` Last updated ${formatDateTime(dataUpdatedAt)}.` : ''
  const subtitle = `Here’s where things stand across your entities.${lastUpdated}`
  return <PageHeader title={`Hello, ${firstName}.`} subtitle={subtitle} />
}
