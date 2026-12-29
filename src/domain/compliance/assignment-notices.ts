import { Assignment, type QueueItem } from '@/contract'
import { ukDay } from '@/domain/uk-day'
import { isOverSla, reviewsOf, timeInQueue } from './queue'
import { lastWorkingMorning } from './working-days'

/** The console checks the SLA each working morning, so an overdue case is news again each day from then. */
export const SLA_CHECK_TIME = '08:00'

/** `day` is the UK date it is still over on, e.g. "2026-12-15", checked at SLA_CHECK_TIME. */
type OverdueNotice = { kind: 'over SLA'; item: QueueItem; days: number; day: string }

type HandedNotice = { kind: 'assigned'; item: QueueItem } & Assignment
export type AssignmentNotice = OverdueNotice | HandedNotice

/** Given to the reviewer by someone else, as the bell tells it; none for a case they claimed or gave themselves. */
function handedTo(item: QueueItem, reviewerId: string): HandedNotice[] {
  const { assignment } = item
  if (!assignment || assignment.by.id === reviewerId) return []

  return [{ kind: 'assigned', item, ...assignment }]
}

/**
 * The bell's "Assigned to you": the reviewer's cases over the SLA, then those someone else gave them, newest first
 * (canvas CmpBell).
 */
export function yourAssignments(items: QueueItem[], reviewerId: string, now = new Date()): AssignmentNotice[] {
  const theirs = reviewsOf(items, reviewerId)

  const checked = lastWorkingMorning(now, SLA_CHECK_TIME)
  const overdue = theirs
    .filter((item) => isOverSla(item, checked))
    .map((item): OverdueNotice => ({ kind: 'over SLA', item, days: timeInQueue(item, checked), day: ukDay(checked) }))

  const handed = theirs
    .filter((item) => !isOverSla(item, checked))
    .flatMap((item) => handedTo(item, reviewerId))
    .sort((a, b) => b.at.localeCompare(a.at))

  return [...overdue, ...handed]
}
