import { HttpResponse, http } from 'msw'
import { RECENT_ACTIVITY, type ActivityEvent } from '@/api/types'
import { read, type StoredActivity } from '../db'
import { api, latency } from '../http'
import { currentUser, signedOut } from './session'

function withEntityName(event: StoredActivity): ActivityEvent {
  const { entityId, ...rest } = event
  const entity = read().entities.find((e) => e.id === entityId)
  if (!entity) throw new Error(`Activity ${event.id} names an unknown entity, ${entityId}`)
  return { ...rest, entityName: entity.name }
}

export const activityHandlers = [
  http.get(api('/activity'), async () => {
    await latency()
    if (!currentUser()) return signedOut()
    const newestFirst = read().activity.toSorted((a, b) => b.at.localeCompare(a.at))
    return HttpResponse.json(newestFirst.slice(0, RECENT_ACTIVITY).map(withEntityName))
  }),
]
