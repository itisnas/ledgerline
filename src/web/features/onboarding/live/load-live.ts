import { notFound, redirect } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/web/api/client'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { applicationQuery } from '../api'

const untilTime = (iso: string) =>
  new Promise((resolve) => setTimeout(resolve, Math.max(0, Date.parse(iso) - Date.now())))

function loadApplication(queryClient: QueryClient, appId: string) {
  return queryClient.ensureQueryData(applicationQuery(appId)).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) throw notFound()

    throw error
  })
}

/**
 * The live page's critical data: it shows the accounts, which open 5 seconds after the approval, so it waits for
 * them. It titles the page and names its entity, whose level of the shell it shows.
 */
export async function loadLive(queryClient: QueryClient, appId: string) {
  const application = await loadApplication(queryClient, appId)
  if (!application.liveAt) throw redirect({ to: '/onboarding/$appId', params: { appId } })

  await untilTime(application.liveAt)

  // Fresh, so the dashboard's list shows it Active too.
  const entities = await queryClient.fetchQuery({ ...entitiesQuery(), staleTime: 0 })
  const entity = entities.find((candidate) => candidate.id === appId)
  if (!entity) throw notFound()

  await queryClient.ensureQueryData(entityAccountsQuery(appId))

  return { title: 'Welcome', entity }
}
