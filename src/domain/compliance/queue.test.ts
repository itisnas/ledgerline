import { describe, expect, it } from 'vitest'
import type { RiskOverride, QueueItem, Screening } from '@/contract'
import { newDraft } from '../onboarding/applications'
import {
  ageTone,
  inTab,
  newReview,
  overviewStats,
  queueItem,
  timeInQueue,
  yourAssignments,
  type QueueTab,
  type SubmittedApplication,
} from './queue'

const NOW = new Date('2026-12-15T12:00:00Z')
const NADIA = 'Nadia Karim'

const BASE: QueueItem = {
  id: 'x',
  reference: 'APP-2026-0001',
  entityName: 'X',
  risk: 'Low',
  status: 'Submitted',
  submittedAt: '2026-12-14T09:00:00Z',
  openRequests: 0,
  changedFields: 0,
}

const KAPPA: QueueItem = {
  ...BASE,
  entityName: 'Kappa',
  status: 'In review',
  reviewer: NADIA,
  submittedAt: '2026-12-08T09:00:00Z',
}
const RHO: QueueItem = {
  ...BASE,
  entityName: 'Rho',
  status: 'In review',
  reviewer: 'Owen Price',
  submittedAt: '2026-12-10T10:00:00Z',
}
const LAMBDA: QueueItem = {
  ...BASE,
  entityName: 'Lambda Pay',
  status: 'More information needed',
  reviewer: NADIA,
  infoRequestedAt: '2026-12-12T11:30:00Z',
}
const SIGMA: QueueItem = { ...BASE, entityName: 'Sigma', submittedAt: '2026-12-10T17:45:00Z' }
const OMICRON: QueueItem = { ...BASE, entityName: 'Omicron', submittedAt: '2026-12-14T11:00:00Z' }
const APPROVED: QueueItem = { ...BASE, status: 'Approved', reviewer: NADIA, decidedAt: '2026-12-14T10:00:00Z' }
const REJECTED: QueueItem = { ...BASE, status: 'Rejected', reviewer: NADIA, decidedAt: '2026-12-10T11:00:00Z' }
const LAST_MONTH: QueueItem = { ...BASE, status: 'Approved', decidedAt: '2026-11-01T10:00:00Z' }
const QUEUE = [KAPPA, RHO, LAMBDA, SIGMA, OMICRON, APPROVED, REJECTED, LAST_MONTH]

describe('timeInQueue', () => {
  it('counts working days since submission while the case is open', () => {
    // Act
    const days = timeInQueue(KAPPA, NOW)

    // Assert
    expect(days).toBe(5)
  })

  it('stops at the decision', () => {
    // Act
    const days = timeInQueue({ ...BASE, submittedAt: '2026-12-08T09:00:00Z', decidedAt: '2026-12-10T09:00:00Z' }, NOW)

    // Assert
    expect(days).toBe(2)
  })
})

describe('ageTone', () => {
  it('is quiet up to 2 days, a warning after 2, and danger after 3, the SLA', () => {
    // Act
    const tones = [1, 2, 3, 4].map(ageTone)

    // Assert
    expect(tones).toEqual(['quiet', 'quiet', 'warning', 'danger'])
  })
})

describe('inTab', () => {
  it('sorts the cases into the queue’s tabs, decided ones from the last 30 days only', () => {
    // Act
    const names = (tab: QueueTab) =>
      QUEUE.filter((candidate) => inTab(tab, candidate, NADIA, NOW)).map((c) => c.entityName)

    // Assert
    expect(names('unassigned')).toEqual(['Sigma', 'Omicron'])
    expect(names('mine')).toEqual(['Kappa'])
    expect(names('review')).toEqual(['Kappa', 'Rho'])
    expect(names('client')).toEqual(['Lambda Pay'])
    expect(names('decided')).toHaveLength(2)
  })
})

describe('overviewStats', () => {
  it('counts the stat cards as on the board, deciding “this week” as the last seven days', () => {
    // Act
    const stats = overviewStats(QUEUE, NADIA, NOW)

    // Assert
    expect(stats).toEqual({
      unassigned: { count: 2, oldestDays: 3 },
      inReview: { count: 2, yours: 1, others: [{ reviewer: 'Owen Price', count: 1 }] },
      waitingOnClient: { count: 1, oldest: LAMBDA },
      slaBreaches: 1,
      decidedThisWeek: { approved: 1, rejected: 1 },
    })
  })
})

describe('queueItem', () => {
  const OMICRON: SubmittedApplication = {
    ...newDraft({
      id: 'omicron',
      reference: 'APP-2026-0449',
      entityName: 'Omicron',
      startedAt: '2026-12-01T09:00:00Z',
    }),
    status: 'Submitted',
    submittedAt: '2026-12-14T11:00:00Z',
    kind: 'Fintech (MSB)',
    businessProfile: { industry: 'Financial services', monthlyVolume: 'Over 10m' },
  }
  const OPEN_HIT: Screening = {
    ranAt: '2026-12-14T12:00:00Z',
    hits: [
      {
        id: 'omicron-pep',
        list: 'PEP',
        personId: 'graham',
        similarity: 82,
        profile: { name: 'Graham K. Whitlock', born: '1962', nationality: 'Ghanaian', position: 'Official' },
      },
    ],
  }

  it('rates an open case by its risk assessment', () => {
    // Act
    const item = queueItem(OMICRON, { ...newReview(), screening: OPEN_HIT })

    // Assert
    expect(item.risk).toBe('High')
  })

  it('rates it as a lead overrode it', () => {
    // Arrange
    const override: RiskOverride = {
      rating: 'Low',
      reason: 'Known to us.',
      by: 'Nadia Karim',
      at: '2026-12-14T12:00:00Z',
    }

    // Act
    const item = queueItem(OMICRON, { ...newReview(), riskOverride: override })

    // Assert
    expect(item.risk).toBe('Low')
  })

  it('keeps a decided case at the rating it was decided at', () => {
    // Act
    const item = queueItem({ ...OMICRON, status: 'Approved' }, { ...newReview(), decidedRisk: 'Medium' })

    // Assert
    expect(item.risk).toBe('Medium')
  })
})

describe('yourAssignments', () => {
  const HANDED_TO_NADIA: QueueItem = { ...LAMBDA, assignment: { by: 'Owen Price', at: '2026-12-03T10:00:00Z' } }

  it('lists the reviewer’s cases over the SLA first, then those someone else gave them, newest first', () => {
    // Arrange
    const older: QueueItem = {
      ...HANDED_TO_NADIA,
      entityName: 'Older',
      assignment: { by: 'Owen Price', at: '2026-12-01T10:00:00Z' },
    }

    // Act
    const notices = yourAssignments([older, HANDED_TO_NADIA, KAPPA, RHO], NADIA, NOW)

    // Assert
    expect(notices).toEqual([
      { kind: 'over SLA', item: KAPPA, days: 5, day: '2026-12-15' },
      { kind: 'assigned', item: HANDED_TO_NADIA, by: 'Owen Price', at: '2026-12-03T10:00:00Z' },
      { kind: 'assigned', item: older, by: 'Owen Price', at: '2026-12-01T10:00:00Z' },
    ])
  })

  it('leaves out a case the reviewer took on themselves, and a decided one', () => {
    // Arrange
    const selfAssigned: QueueItem = { ...HANDED_TO_NADIA, assignment: { by: NADIA, at: '2026-12-03T10:00:00Z' } }
    const decided: QueueItem = { ...APPROVED, assignment: { by: 'Owen Price', at: '2026-12-03T10:00:00Z' } }

    // Act
    const notices = yourAssignments([selfAssigned, decided], NADIA, NOW)

    // Assert
    expect(notices).toEqual([])
  })

  it('before the morning check, still reminds as of the last one', () => {
    // Arrange: Tuesday 15 December at 07:00, before that day's check.
    const early = new Date('2026-12-15T07:00:00Z')

    // Act
    const [kappa] = yourAssignments([KAPPA], NADIA, early)

    // Assert
    expect(kappa).toEqual({ kind: 'over SLA', item: KAPPA, days: 4, day: '2026-12-14' })
  })
})
