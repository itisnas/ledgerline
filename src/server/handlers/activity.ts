import { endpoints, RECENT_ACTIVITY, type ActivityEvent } from '@/contract'
import { route } from '../http'
import { latency } from '../latency'
import { activityOn } from '../store/activity'
import { settle } from '../store/applications'
import type { StoredActivity } from '../store/db'
import { entitiesOf, entityById } from '../store/entities'
import { withUser } from '../guards'

function withEntityName({ entityId, ...event }: StoredActivity): ActivityEvent {
  return { ...event, entityName: entityById(entityId).name }
}

export const activityHandlers = [
  route(endpoints.activity, async () => {
    await latency()

    return withUser((user) => {
      settle()
      const theirs = new Set(entitiesOf(user.id).map((entity) => entity.id))

      return activityOn(theirs).slice(0, RECENT_ACTIVITY).map(withEntityName)
    })
  }),
]
