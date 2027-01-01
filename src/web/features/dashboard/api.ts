import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { apiClient } from '@/web/api/client'
import { entitiesQuery } from '@/web/api/entities'
import { queryKeys } from '@/web/api/query-keys'
import { ENTITY_STATUS, endpoints, type Entity } from '@/contract'

export function activityQuery() {
  return queryOptions({
    queryKey: queryKeys.activity,
    queryFn: () => apiClient.get(endpoints.activity),
    // Submitting and compliance's decisions add to it from other pages, so it's fetched afresh each time it opens.
    staleTime: 0,
  })
}

const OPENING_POLL_MS = 1000

/** Approved, its accounts about to open: seconds later the backend makes it Active. */
const isOpening = (entity: Entity) => entity.status === ENTITY_STATUS.approved

/** The user's entities for the dashboard, which follows one going live: asked for again until it is, then its activity. */
export function useDashboardEntities() {
  const queryClient = useQueryClient()
  const entities = useQuery({
    ...entitiesQuery(),
    refetchInterval: (query) => (query.state.data?.some(isOpening) ? OPENING_POLL_MS : false),
  })
  // Counted, as two can be opening at once and go live apart.
  const opening = entities.data?.filter(isOpening).length

  useEffect(() => {
    if (!opening) return

    // Run when the count changes: one is live, and the activity has its line by then.
    return () => void queryClient.invalidateQueries({ queryKey: queryKeys.activity })
  }, [opening, queryClient])

  return entities
}
