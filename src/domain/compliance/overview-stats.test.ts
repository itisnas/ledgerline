import { describe, expect, it } from 'vitest'
import { LAMBDA, NOW, QUEUE } from '@/test/queue-items'
import { overviewStats } from './overview-stats'
import { NADIA, OWEN } from '@/test/people'

describe('overviewStats', () => {
  it('counts the stat cards as on the board, deciding “this week” as the last seven days', () => {
    // Act
    const stats = overviewStats(QUEUE, NADIA.id, NOW)

    // Assert
    expect(stats).toEqual({
      unassigned: { count: 2, oldestDays: 3 },
      inReview: { count: 2, yours: 1, others: [{ reviewer: OWEN, count: 1 }] },
      waitingOnClient: { count: 1, oldest: LAMBDA },
      slaBreaches: 1,
      decidedThisWeek: { approved: 1, rejected: 1 },
    })
  })
})
