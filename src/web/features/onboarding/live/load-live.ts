import { notFound, redirect } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { notFoundOn404 } from '@/web/api/not-found'
import { queryKeys } from '@/web/api/query-keys'
import { applicationQuery } from '../api'

const untilTime = (iso: string) =>
  new Promise((resolve) => setTimeout(resolve, Math.max(0, Date.parse(iso) - Date.now())))

/**
 * The live page's critical data: it shows the accounts, which open 5 seconds after the approval, so it waits for
 * them. It titles the page and names its entity, whose level of the shell it shows. Once the client has left (`signal`),
 * it stops: what it cancels and drops, the page they went to may be waiting for.
 */
export async function loadLive(queryClient: QueryClient, appId: string, signal: AbortSignal) {
  const application = await queryClient.ensureQueryData(applicationQuery(appId)).catch(notFoundOn404)
  if (!application.liveAt) throw redirect({ to: '/onboarding/$appId', params: { appId } })

  await untilTime(application.liveAt)
  signal.throwIfAborted()

  // Fresh, so the dashboard's list shows it Active too. The shell may still be waiting for a list from before the
  // accounts opened, and fetchQuery would join that request, so it's dropped first.
  await queryClient.cancelQueries({ queryKey: entitiesQuery().queryKey, exact: true })
  const entities = await queryClient.fetchQuery({ ...entitiesQuery(), staleTime: 0 })
  signal.throwIfAborted()

  const entity = entities.find((candidate) => candidate.id === appId)
  if (!entity) throw notFound()

  // The preview may have loaded the entity's banking while it had none. Dropped, not refetched, so the dashboard, which
  // takes any cached summary, asks again too.
  queryClient.removeQueries({ queryKey: queryKeys.entity(appId).all })
  await queryClient.ensureQueryData(entityAccountsQuery(appId))

  return { title: 'Welcome', entity }
}
