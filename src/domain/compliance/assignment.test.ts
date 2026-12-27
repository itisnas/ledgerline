import { describe, expect, it } from 'vitest'
import type { Application } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import { assigned, claimed } from './assignment'

const AT = '2026-12-15T12:00:00Z'
const NADIA = 'Nadia Karim'
const OWEN = 'Owen Price'

const SUBMITTED = submitted(
  newDraft({
    id: 'omicron',
    reference: 'APP-2026-0449',
    entityName: 'Omicron Freight',
    startedAt: '2026-12-01T09:00:00Z',
  }),
  '2026-12-14T15:10:00Z',
)

const inReviewWith = (reviewer: string): Application => ({
  ...SUBMITTED,
  status: 'In review',
  reviewer,
  reviewStartedAt: '2026-12-14T16:00:00Z',
})

describe('claiming a case', () => {
  it('puts an unassigned case in review with whoever claims it, from now', () => {
    // Arrange
    // Act
    const result = claimed(SUBMITTED, NADIA, AT)

    // Assert
    expect(result).toMatchObject({ status: 'In review', reviewer: NADIA, reviewStartedAt: AT })
  })
})

describe('assigning a case', () => {
  it('puts an unassigned case in review with the reviewer chosen', () => {
    // Arrange
    // Act
    const result = assigned(SUBMITTED, OWEN, AT)

    // Assert
    expect(result).toMatchObject({ status: 'In review', reviewer: OWEN, reviewStartedAt: AT })
  })

  it('hands a case in review to another reviewer, keeping when its review started', () => {
    // Arrange
    // Act
    const result = assigned(inReviewWith(NADIA), OWEN, AT)

    // Assert
    expect(result).toMatchObject({ status: 'In review', reviewer: OWEN, reviewStartedAt: '2026-12-14T16:00:00Z' })
  })

  it('keeps a case waiting on the client waiting, with its new reviewer', () => {
    // Arrange
    const waiting: Application = { ...inReviewWith(NADIA), status: 'More information needed' }

    // Act
    const result = assigned(waiting, OWEN, AT)

    // Assert
    expect(result).toMatchObject({ status: 'More information needed', reviewer: OWEN })
  })
})
