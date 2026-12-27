import { itemsAwaiting } from '@/domain/banking/approvals'
import { isApplication } from '@/domain/onboarding/applications'
import { awaitingOf, useCachedEntities } from '@/web/api/entities'

/**
 * What waits for the user's approval, from the entity list as everywhere: in the entity whose screens are open, or
 * across all their entities at the global level. Nothing until the list is known, so no count shows that the page
 * then contradicts. Read, never watched: the starting shell draws this too, and a watcher's unmount there ends the
 * retries of a request a loader waits on. The app shell watches the list, so the count follows it.
 */
export function useApprovals(entityId: string | undefined) {
  const entities = useCachedEntities()
  if (!entities) return undefined

  // Applications have no screens, so nothing to approve.
  const counted = entities.filter((entity) => !isApplication(entity) && (!entityId || entity.id === entityId))

  return counted.reduce((total, entity) => total + itemsAwaiting(awaitingOf(entity)), 0)
}
