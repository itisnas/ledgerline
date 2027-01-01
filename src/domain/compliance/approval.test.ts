import { describe, expect, it } from 'vitest'
import { type Application, type Approval, type Screening, type ScreeningHit } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import { everyFieldVerified } from '@/test/finish-review'
import {
  approvalGaps,
  approvalRefusal,
  approvalsNeeded,
  approved,
  isLive,
  rejected,
  rejectionRefusal,
  type Approver,
} from './approval'
import { NADIA, OWEN } from '@/test/people'
import type { HeldCase } from './review'

const CASE: Application = {
  ...submitted(
    newDraft({
      id: 'kappa',
      reference: 'APP-2026-0431',
      entityName: 'Kappa Logistics',
      startedAt: '2026-11-03T10:00:00Z',
    }),
    '2026-12-08T09:00:00Z',
  ),
  status: 'in_review',
  reviewer: 'Nadia Karim',
  kind: 'private_limited_company',
  people: [
    {
      id: 'andrew',
      version: 1,
      isYou: true,
      roles: ['director'],
      firstName: 'Andrew',
      lastName: 'Mensah',
      dateOfBirth: '1979-03-22',
      email: 'andrew@acmecorp.co.uk',
      mobileCode: '+44',
      mobileNumber: '7700 900482',
      homeAddress: '1 High Street, Manchester',
      idCheck: 'verified',
    },
  ],
}

const HIT: ScreeningHit = {
  id: 'kappa-pep',
  list: 'PEP',
  personId: 'andrew',
  similarity: 82,
  profile: { name: 'Andrew K. Mensah', born: '1961', nationality: 'Ghanaian', position: 'Official' },
}

const TRUE_SANCTIONS: ScreeningHit = {
  ...HIT,
  list: 'Sanctions',
  resolution: { verdict: 'True match', note: 'Same person.', by: NADIA, at: '2026-12-14T10:00:00Z' },
}

const screening = (...hits: ScreeningHit[]): Screening => ({ ranAt: '2026-12-08T10:00:00Z', hits })

describe('approvalGaps', () => {
  it('counts the sections not yet verified and the hits still open', () => {
    // Act
    const gaps = approvalGaps(CASE, [], screening(HIT))

    // Assert
    expect(gaps).toEqual({ sections: 7, hits: 1, sanctionsMatch: false })
  })

  it('finds nothing in the way once every section is verified and every hit resolved', () => {
    // Act
    const gaps = approvalGaps(CASE, everyFieldVerified(CASE), screening())

    // Assert
    expect(gaps).toEqual({ sections: 0, hits: 0, sanctionsMatch: false })
  })

  it('notes a true sanctions match, which blocks approval', () => {
    // Act
    const gaps = approvalGaps(CASE, everyFieldVerified(CASE), screening(TRUE_SANCTIONS))

    // Assert
    expect(gaps.sanctionsMatch).toBe(true)
  })
})

const HELD: HeldCase = { status: 'in_review', reviewer: NADIA }
const READY = { sections: 0, hits: 0, sanctionsMatch: false }
const LEAD: Approver = { ...NADIA, title: 'Compliance lead' }
const ANALYST: Approver = { ...OWEN, title: 'Compliance analyst' }
const PRIYA: Approver = { id: 'u-priya', name: 'Priya Shah', title: 'Compliance analyst' }

const firstBy = ({ id, name, title }: Approver): Approval => ({
  by: { id, name },
  title,
  note: 'All checked.',
  at: '2026-12-15T10:00:00Z',
})

describe('approvalRefusal', () => {
  it('lets the case’s reviewer approve once nothing is left', () => {
    // Act
    const refusal = approvalRefusal(HELD, LEAD, READY, [])

    // Assert
    expect(refusal).toBeUndefined()
  })

  it.each([
    ['a section is left', { ...READY, sections: 1 }],
    ['a hit is open', { ...READY, hits: 1 }],
    ['a true sanctions match stands', { ...READY, sanctionsMatch: true }],
  ])('refuses while %s', (_case, gaps) => {
    // Act
    const refusal = approvalRefusal(HELD, LEAD, gaps, [])

    // Assert
    expect(refusal).toBe('not ready')
  })

  it('refuses another reviewer the first approval', () => {
    // Act
    const refusal = approvalRefusal(HELD, ANALYST, READY, [])

    // Assert
    expect(refusal).toBe('not yours')
  })

  it('refuses a case waiting on the client, and one already decided', () => {
    // Act
    const sentBack = approvalRefusal({ ...HELD, status: 'more_information_needed' }, LEAD, READY, [])
    const decided = approvalRefusal({ ...HELD, status: 'rejected' }, LEAD, READY, [])

    // Assert
    expect(sentBack).toBe('sent back')
    expect(decided).toBe('decided')
  })

  it('gives the second approval to someone else, so long as one of the two is a lead: the four-eyes rule', () => {
    // Act
    const analystAfterLead = approvalRefusal(HELD, ANALYST, READY, [firstBy(LEAD)])
    const leadAfterAnalyst = approvalRefusal(HELD, LEAD, READY, [firstBy(ANALYST)])
    const analystAfterAnalyst = approvalRefusal(HELD, PRIYA, READY, [firstBy(ANALYST)])
    const same = approvalRefusal(HELD, LEAD, READY, [firstBy(LEAD)])

    // Assert
    expect(analystAfterLead).toBeUndefined()
    expect(leadAfterAnalyst).toBeUndefined()
    expect(analystAfterAnalyst).toBe('no lead')
    expect(same).toBe('approved already')
  })
})

describe('approvalsNeeded', () => {
  it('needs two approvals for High risk and one otherwise', () => {
    // Act
    const needed = [approvalsNeeded('Low'), approvalsNeeded('Medium'), approvalsNeeded('High')]

    // Assert
    expect(needed).toEqual([1, 1, 2])
  })
})

describe('approved and rejected', () => {
  it('approves now, and opens the accounts five seconds later', () => {
    // Act
    const result = approved(CASE, '2026-12-15T10:12:00.000Z')

    // Assert
    expect(result).toMatchObject({
      status: 'approved',
      decidedAt: '2026-12-15T10:12:00.000Z',
      liveAt: '2026-12-15T10:12:05.000Z',
    })
  })

  it('is live once its accounts have opened', () => {
    // Arrange
    const result = approved(CASE, '2026-12-15T10:12:00.000Z')

    // Act
    const before = isLive(result, Date.parse('2026-12-15T10:12:04.999Z'))
    const after = isLive(result, Date.parse('2026-12-15T10:12:05.000Z'))

    // Assert
    expect([before, after]).toEqual([false, true])
  })

  it('rejects with the explanation the client sees', () => {
    // Act
    const result = rejected(CASE, 'We couldn’t verify the source of funds.', '2026-12-15T10:12:00.000Z')

    // Assert
    expect(result).toMatchObject({
      status: 'rejected',
      decidedAt: '2026-12-15T10:12:00.000Z',
      rejectionReason: 'We couldn’t verify the source of funds.',
    })
  })
})

describe('rejectionRefusal', () => {
  it('lets the case’s reviewer reject while it is in review, whatever is left to check', () => {
    // Act
    const refusal = rejectionRefusal(HELD, NADIA.id)

    // Assert
    expect(refusal).toBeUndefined()
  })

  it('refuses someone else’s case, one waiting on the client and one already decided', () => {
    // Act
    const refusals = [
      rejectionRefusal(HELD, OWEN.id),
      rejectionRefusal({ ...HELD, status: 'more_information_needed' }, NADIA.id),
      rejectionRefusal({ ...HELD, status: 'approved' }, NADIA.id),
    ]

    // Assert
    expect(refusals).toEqual(['not yours', 'sent back', 'decided'])
  })
})
