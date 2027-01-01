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

describe('activityLine', () => {
  it('says a request for one thing in the singular', () => {
    // Act
    const line = activityLine(
      withStatus('in_review'),
      withStatus('more_information_needed', {
        requests: [{ section: 'Documents', message: 'Please upload a newer one.' }],
      }),
    )

    // Assert
    expect(line).toEqual({ message: 'Compliance asked Kappa Logistics for 1 more item', tone: 'warning' })
  })

  it('says nothing when a save leaves the status as it was', () => {
    // Act
    const line = activityLine(DRAFT, withStatus('draft', { entityName: 'Kappa' }))

    // Assert
    expect(line).toBeUndefined()
  })

  it('says nothing when a reviewer takes the case', () => {
    // Act
    const line = activityLine(withStatus('submitted'), withStatus('in_review'))

    // Assert
    expect(line).toBeUndefined()
  })
})
