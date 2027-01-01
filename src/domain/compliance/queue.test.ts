import { describe, expect, it } from 'vitest'
import type { RiskOverride, Screening } from '@/contract'
import { BASE, KAPPA, NOW, QUEUE } from '@/test/queue-items'
import { newDraft } from '../onboarding/applications'
import { ageTone, inTab, queueItem, timeInQueue, type QueueTab, type SubmittedApplication } from './queue'
import { newReview } from './review-record'
import { NADIA } from '@/test/people'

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
      QUEUE.filter((candidate) => inTab(tab, candidate, NADIA.id, NOW)).map((c) => c.entityName)

    // Assert
    expect(names('unassigned')).toEqual(['Sigma', 'Omicron'])
    expect(names('mine')).toEqual(['Kappa'])
    expect(names('review')).toEqual(['Kappa', 'Rho'])
    expect(names('client')).toEqual(['Lambda Pay'])
    expect(names('decided')).toHaveLength(2)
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
    status: 'submitted',
    submittedAt: '2026-12-14T11:00:00Z',
    kind: 'fintech_money_service_business',
    businessProfile: { industry: 'financial_services', monthlyVolume: 'over_10m' },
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
      by: NADIA,
      at: '2026-12-14T12:00:00Z',
    }

    // Act
    const item = queueItem(OMICRON, { ...newReview(), riskOverride: override })

    // Assert
    expect(item.risk).toBe('Low')
  })

  it('keeps a decided case at the rating it was decided at', () => {
    // Act
    const item = queueItem({ ...OMICRON, status: 'approved' }, { ...newReview(), decidedRisk: 'Medium' })

    // Assert
    expect(item.risk).toBe('Medium')
  })
})
