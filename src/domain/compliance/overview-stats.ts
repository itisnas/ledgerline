import { APPLICATION_STATUS, type Person, type QueueItem } from '@/contract'
import {
  bySubmission,
  decidedWithin,
  isInReview,
  isOverSla,
  isUnassigned,
  isWaitingOnClient,
  timeInQueue,
} from './queue'

type ReviewerCount = { reviewer: Person; count: number }

export type OverviewStats = {
  unassigned: { count: number; oldestDays: number }
  inReview: { count: number; yours: number; others: ReviewerCount[] }
  waitingOnClient: { count: number; oldest?: QueueItem }
  slaBreaches: number
  decidedThisWeek: { approved: number; rejected: number }
}

/** How many cases each reviewer other than this one holds. */
function othersCounts(items: QueueItem[], reviewerId: string): ReviewerCount[] {
  const counts = new Map<string, ReviewerCount>()
  for (const { reviewer } of items) {
    if (!reviewer || reviewer.id === reviewerId) continue

    counts.set(reviewer.id, { reviewer, count: (counts.get(reviewer.id)?.count ?? 0) + 1 })
  }

  return [...counts.values()]
}

/** The overview's stat cards, for a reviewer. "This week" is the last seven days. */
export function overviewStats(items: QueueItem[], reviewerId: string, now = new Date()): OverviewStats {
  const unassigned = items.filter(isUnassigned)
  const inReview = items.filter(isInReview)
  const waiting = items.filter(isWaitingOnClient).sort(bySubmission)
  const decided = items.filter((item) => decidedWithin(item, 7, now))

  return {
    unassigned: {
      count: unassigned.length,
      oldestDays: Math.max(0, ...unassigned.map((item) => timeInQueue(item, now))),
    },
    inReview: {
      count: inReview.length,
      yours: inReview.filter((item) => item.reviewer?.id === reviewerId).length,
      others: othersCounts(inReview, reviewerId),
    },
    waitingOnClient: { count: waiting.length, oldest: waiting[0] },
    slaBreaches: inReview.filter((item) => isOverSla(item, now)).length,
    decidedThisWeek: {
      approved: decided.filter((item) => item.status === APPLICATION_STATUS.approved).length,
      rejected: decided.filter((item) => item.status === APPLICATION_STATUS.rejected).length,
    },
  }
}
