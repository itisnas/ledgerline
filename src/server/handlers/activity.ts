import { endpoints, RECENT_ACTIVITY, type ActivityEvent } from '@/contract'
import { latency, route } from '../http'
import { activityOn } from '../store/activity'
import { settle } from '../store/applications'
import type { StoredActivity } from '../store/db'
import { entitiesOf, entityById } from '../store/entities'
import { currentUser } from '../store/users'
import { signedOut } from '../guards'

function withEntityName({ entityId, ...event }: StoredActivity): ActivityEvent {
  return { ...event, entityName: entityById(entityId).name }
}

export const activityHandlers = [
  route(endpoints.activity, async () => {
    await latency()

    const user = currentUser()
    if (!user) return signedOut()

    settle()
    const theirs = new Set(entitiesOf(user.id).map((entity) => entity.id))

    return activityOn(theirs).slice(0, RECENT_ACTIVITY).map(withEntityName)
  }),
]
