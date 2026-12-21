import { endpoints, RECENT_ACTIVITY, type ActivityEvent } from '@/api/contract'
import { read, type StoredActivity } from '../db'
import { latency, route } from '../http'
import { entitiesOf } from './entities'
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
    const user = currentUser()
    if (!user) return signedOut()
    const theirs = new Set(entitiesOf(user).map((entity) => entity.id))
    const newestFirst = read()
      .activity.filter((event) => theirs.has(event.entityId))
      .toSorted((a, b) => b.at.localeCompare(a.at))
    return newestFirst.slice(0, RECENT_ACTIVITY).map(withEntityName)
  }),
]
