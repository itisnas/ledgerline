import { describe, expect, it } from 'vitest'
import type { QueueItem } from '@/contract'
import { APPROVED, KAPPA, LAMBDA, NOW, RHO } from '@/test/queue-items'
import { yourAssignments } from './assignment-notices'
import { NADIA, OWEN } from '@/test/people'

describe('yourAssignments', () => {
  const HANDED_TO_NADIA: QueueItem = { ...LAMBDA, assignment: { by: OWEN, at: '2026-12-03T10:00:00Z' } }

  it('lists the reviewer’s cases over the SLA first, then those someone else gave them, newest first', () => {
    // Arrange
    const older: QueueItem = {
      ...HANDED_TO_NADIA,
      entityName: 'Older',
      assignment: { by: OWEN, at: '2026-12-01T10:00:00Z' },
    }

    // Act
    const notices = yourAssignments([older, HANDED_TO_NADIA, KAPPA, RHO], NADIA.id, NOW)

    // Assert
    expect(notices).toEqual([
      { kind: 'over SLA', item: KAPPA, days: 5, day: '2026-12-15' },
      { kind: 'assigned', item: HANDED_TO_NADIA, by: OWEN, at: '2026-12-03T10:00:00Z' },
      { kind: 'assigned', item: older, by: OWEN, at: '2026-12-01T10:00:00Z' },
    ])
  })

  it('leaves out a case the reviewer took on themselves, and a decided one', () => {
    // Arrange
    const selfAssigned: QueueItem = { ...HANDED_TO_NADIA, assignment: { by: NADIA, at: '2026-12-03T10:00:00Z' } }
    const decided: QueueItem = { ...APPROVED, assignment: { by: OWEN, at: '2026-12-03T10:00:00Z' } }

    // Act
    const notices = yourAssignments([selfAssigned, decided], NADIA.id, NOW)

    // Assert
    expect(notices).toEqual([])
  })

  it('before the morning check, still reminds as of the last one', () => {
    // Arrange: Tuesday 15 December at 07:00, before that day's check.
    const early = new Date('2026-12-15T07:00:00Z')

    // Act
    const [kappa] = yourAssignments([KAPPA], NADIA.id, early)

    // Assert
    expect(kappa).toEqual({ kind: 'over SLA', item: KAPPA, days: 4, day: '2026-12-14' })
  })
})
