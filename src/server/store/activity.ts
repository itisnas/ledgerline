import { read } from './db'

/** The events on these entities, newest first. */
export function activityOn(entityIds: Set<string>) {
  return read()
    .activity.filter((event) => entityIds.has(event.entityId))
    .toSorted((a, b) => b.at.localeCompare(a.at))
}
