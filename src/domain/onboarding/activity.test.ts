import { describe, expect, it } from 'vitest'
import type { Application, ApplicationStatus } from '@/contract'
import { activityLine } from './activity'
import { newDraft } from './applications'

const DRAFT = newDraft({
  id: 'kappa',
  reference: 'APP-2026-0466',
  entityName: 'Kappa Logistics',
  startedAt: '2026-12-08T09:00:00Z',
})

const withStatus = (status: ApplicationStatus, change: Partial<Application> = {}): Application => ({
  ...DRAFT,
  ...change,
  status,
})

const REQUEST = { section: 'Documents', message: 'Please upload a newer one.' } as const

describe('activityLine', () => {
  it.each([
    ['submitting', 'Draft', withStatus('Submitted'), 'Kappa Logistics was submitted to compliance', 'info'],
    [
      'resubmitting',
      'More information needed',
      withStatus('In review'),
      'Kappa Logistics was resubmitted to compliance',
      'info',
    ],
    [
      'a request for two things',
      'In review',
      withStatus('More information needed', { requests: [REQUEST, REQUEST] }),
      'Compliance asked Kappa Logistics for 2 more items',
      'warning',
    ],
    [
      'a request for one thing',
      'In review',
      withStatus('More information needed', { requests: [REQUEST] }),
      'Compliance asked Kappa Logistics for 1 more item',
      'warning',
    ],
    ['an approval', 'In review', withStatus('Approved'), 'Compliance approved Kappa Logistics', 'done'],
    [
      'a rejection, without its reason',
      'In review',
      withStatus('Rejected', { rejectionReason: 'We can’t confirm your source of funds.' }),
      'Compliance rejected Kappa Logistics',
      'danger',
    ],
  ] as const)('says %s in one line', (_event, before, after, message, tone) => {
    // Act
    const line = activityLine(withStatus(before), after)

    // Assert
    expect(line).toEqual({ message, tone })
  })

  it('says nothing when a save leaves the status as it was', () => {
    // Act
    const line = activityLine(DRAFT, withStatus('Draft', { entityName: 'Kappa' }))

    // Assert
    expect(line).toBeUndefined()
  })

  it('says nothing when a reviewer takes the case', () => {
    // Act
    const line = activityLine(withStatus('Submitted'), withStatus('In review'))

    // Assert
    expect(line).toBeUndefined()
  })
})
