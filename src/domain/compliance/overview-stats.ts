import type { QueueItem } from '@/contract'
import {
  bySubmission,
  decidedWithin,
  isInReview,
  isOverSla,
  isUnassigned,
  isWaitingOnClient,
  timeInQueue,
} from './queue'

type ReviewerCount = { reviewer: string; count: number }

export type OverviewStats = {
  unassigned: { count: number; oldestDays: number }
  inReview: { count: number; yours: number; others: ReviewerCount[] }
  waitingOnClient: { count: number; oldest?: QueueItem }
  slaBreaches: number
  decidedThisWeek: { approved: number; rejected: number }
}

/** How many cases each reviewer other than `reviewer` holds. */
function othersCounts(items: QueueItem[], reviewer: string): ReviewerCount[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (item.reviewer && item.reviewer !== reviewer) counts.set(item.reviewer, (counts.get(item.reviewer) ?? 0) + 1)
  }

  return [...counts].map(([name, count]) => ({ reviewer: name, count }))
}

/** The overview's stat cards, for `reviewer`. "This week" is the last seven days. */
export function overviewStats(items: QueueItem[], reviewer: string, now = new Date()): OverviewStats {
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
      yours: inReview.filter((item) => item.reviewer === reviewer).length,
      others: othersCounts(inReview, reviewer),
    },
    waitingOnClient: { count: waiting.length, oldest: waiting[0] },
    slaBreaches: inReview.filter((item) => isOverSla(item, now)).length,
    decidedThisWeek: {
      approved: decided.filter((item) => item.status === 'Approved').length,
      rejected: decided.filter((item) => item.status === 'Rejected').length,
    },
  }
}
