import { describe, expect, it } from 'vitest'
import type { Application, FieldCheck } from '@/contract'
import { newDraft, resubmitted, submitted } from '../onboarding/applications'
import { flaggedRequests, infoRequestRefusal, sentBack, type InfoRequestRefusal } from './info-request'

const ADDRESS_FLAG: FieldCheck = {
  section: 'Company details',
  field: 'registeredAddress',
  verdict: 'Flagged',
  message: 'Please confirm your registered address.',
}

const PROOF_FLAG: FieldCheck = {
  section: 'Documents',
  field: 'proofOfAddress',
  verdict: 'Flagged',
  message: 'Please upload a proof of address dated after 18 September 2026.',
}

const NAME_VERIFIED: FieldCheck = { section: 'Company details', field: 'legalName', verdict: 'Verified' }

/** Kappa Logistics, claimed by Nadia Karim. */
const IN_REVIEW: Application = {
  ...submitted(
    newDraft({
      id: 'kappa',
      reference: 'APP-2026-0431',
      entityName: 'Kappa Logistics',
      startedAt: '2026-11-03T10:00:00Z',
    }),
    '2026-12-08T09:00:00Z',
  ),
  status: 'In review',
  reviewer: 'Nadia Karim',
}

describe('flaggedRequests', () => {
  it('turns each flagged field into a request in its section, in the reviewer’s words, and leaves verified ones out', () => {
    // Act
    const requests = flaggedRequests([ADDRESS_FLAG, NAME_VERIFIED, PROOF_FLAG])

    // Assert
    expect(requests).toEqual([
      { section: 'Company details', message: 'Please confirm your registered address.' },
      { section: 'Documents', message: 'Please upload a proof of address dated after 18 September 2026.' },
    ])
  })
})

describe('infoRequestRefusal', () => {
  const ASKERS: [string, string, Application, FieldCheck[], InfoRequestRefusal | undefined][] = [
    ['its reviewer, with flags', 'Nadia Karim', IN_REVIEW, [ADDRESS_FLAG], undefined],
    ['someone else', 'Tom Hughes', IN_REVIEW, [ADDRESS_FLAG], 'not yours'],
    ['its reviewer, once decided', 'Nadia Karim', { ...IN_REVIEW, status: 'Approved' }, [ADDRESS_FLAG], 'decided'],
    [
      'its reviewer, once sent back',
      'Nadia Karim',
      { ...IN_REVIEW, status: 'More information needed' },
      [ADDRESS_FLAG],
      'sent back',
    ],
    ['its reviewer, with nothing flagged', 'Nadia Karim', IN_REVIEW, [NAME_VERIFIED], 'nothing flagged'],
  ]

  it.each(ASKERS)('lets %s send a request, or says why not', (_who, reviewer, application, checks, refusal) => {
    // Act, Assert
    expect(infoRequestRefusal(application, reviewer, checks)).toBe(refusal)
  })
})

describe('sentBack', () => {
  const at = '2026-12-14T11:30:00Z'
  const requests = flaggedRequests([ADDRESS_FLAG, PROOF_FLAG])

  it('waits on the client, with the requests, when they were sent and the note', () => {
    // Act
    const application = sentBack(IN_REVIEW, requests, 'Two small things before we can finish.', at)

    // Assert
    expect(application).toMatchObject({
      status: 'More information needed',
      requests,
      infoRequestedAt: at,
      infoNote: 'Two small things before we can finish.',
    })
  })

  it('marks each requested section Action required, and leaves the others as they were', () => {
    // Act
    const { sections } = sentBack(IN_REVIEW, requests, '', at)

    // Assert
    expect(sections.filter((section) => section.status === 'Action required').map((section) => section.name)).toEqual([
      'Company details',
      'Documents',
    ])
  })

  it('keeps no note when the reviewer wrote none', () => {
    // Act
    const application = sentBack(IN_REVIEW, requests, '', at)

    // Assert
    expect(application.infoNote).toBeUndefined()
  })

  it('drops the note once the client resubmits', () => {
    // Arrange
    const waiting = sentBack(IN_REVIEW, requests, 'Two small things before we can finish.', at)

    // Act
    const back = resubmitted(waiting, '2026-12-15T09:00:00Z')

    // Assert
    expect(back.infoNote).toBeUndefined()
  })
})
