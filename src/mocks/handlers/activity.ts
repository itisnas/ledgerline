import { endpoints, RECENT_ACTIVITY, type ActivityEvent } from '@/api/contract'
import { read, type StoredActivity } from '../db'
import { latency, route } from '../http'
import { currentUser, signedOut } from './session'

function withEntityName(event: StoredActivity): ActivityEvent {
  const { entityId, ...rest } = event
  const entity = read().entities.find((e) => e.id === entityId)
  if (!entity) throw new Error(`Activity ${event.id} names an unknown entity, ${entityId}`)
  return { ...rest, entityName: entity.name }
}

export const activityHandlers = [
  route(endpoints.activity, async () => {
    await latency()
    if (!currentUser()) return signedOut()
    const newestFirst = read().activity.toSorted((a, b) => b.at.localeCompare(a.at))
    return newestFirst.slice(0, RECENT_ACTIVITY).map(withEntityName)
  }),
]
