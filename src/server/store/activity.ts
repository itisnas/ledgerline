import type { ActivityLine } from '@/domain/onboarding/activity'
import { read, type Db } from './db'

/** The events on these entities, newest first. */
export function activityOn(entityIds: Set<string>) {
  return read()
    .activity.filter((event) => entityIds.has(event.entityId))
    .toSorted((a, b) => b.at.localeCompare(a.at))
}

/** Adds a line to `db`, inside the write that brought it about. First, so of two at the same moment the later leads. */
export function addActivity(db: Db, entityId: string, line: ActivityLine, at: string) {
  db.activity.unshift({ id: crypto.randomUUID(), entityId, at, ...line })
}
