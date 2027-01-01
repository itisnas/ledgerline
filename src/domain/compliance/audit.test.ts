import { describe, expect, it } from 'vitest'
import type { Application, ApplicationPerson, FieldCheck, FieldRef, ScreeningHit } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import {
  approvedEvent,
  assignedEvent,
  checkEvents,
  claimedEvent,
  hitResolvedEvent,
  infoRequestedEvent,
  rejectedEvent,
  resubmittedEvent,
  riskOverriddenEvent,
  submittedEvent,
  type AuditEvent,
} from './audit'
import { NADIA, OWEN } from '@/test/people'

const DANIEL: ApplicationPerson = {
  id: 'daniel',
  version: 1,
  isYou: false,
  roles: ['director'],
  firstName: 'Daniel',
  lastName: 'Osei',
  dateOfBirth: '1984-06-02',
  email: 'daniel.osei@lambdapay.io',
  mobileCode: '+44',
  mobileNumber: '7700 900123',
  homeAddress: '2 Low Street, Leeds',
  idCheck: 'verified',
}

const LAMBDA: Application = {
  ...submitted(
    newDraft({ id: 'lambda', reference: 'APP-2026-0420', entityName: 'Lambda Pay', startedAt: '2026-11-03T10:00:00Z' }),
    '2026-12-01T09:00:00Z',
  ),
  people: [DANIEL],
}

const verified = (section: FieldCheck['section'], field: string): FieldCheck => ({
  section,
  field,
  verdict: 'Verified',
})

const flagged = (section: FieldCheck['section'], field: string): FieldCheck => ({
  section,
  field,
  verdict: 'Flagged',
  message: 'Please check this.',
})

const PEP_HIT: ScreeningHit = {
  id: 'lambda-pep',
  list: 'PEP',
  personId: 'daniel',
  similarity: 91,
  profile: { name: 'Daniel Osei', born: '1961', nationality: 'Ghana', position: 'Former minister' },
}

describe('how the audit log words each action (canvas CmpAudit, and the workspace’s Audit)', () => {
  const EVENTS: [string, () => AuditEvent, AuditEvent][] = [
    [
      'a submission',
      () => submittedEvent(),
      { action: 'Submitted', detail: '7 of 7 sections', summary: 'Submitted the application' },
    ],
    [
      'a claim',
      () => claimedEvent(),
      { action: 'Claimed', detail: 'Moved to In review', summary: 'Claimed the application' },
    ],
    [
      'an assignment',
      () => assignedEvent('Nadia Karim'),
      { action: 'Assigned', detail: 'To Nadia Karim', summary: 'Assigned the application to Nadia Karim' },
    ],
    [
      'a resolved hit, with its note',
      () => hitResolvedEvent(PEP_HIT, { verdict: 'False positive', note: 'Different company, same name.' }),
      {
        action: 'Hit resolved',
        detail: 'PEP · false positive · “Different company, same name.”',
        summary: 'Resolved the PEP hit as a false positive',
      },
    ],
    [
      'a lead’s rating, with the one it replaced and why',
      () => riskOverriddenEvent('High', { rating: 'Medium', reason: 'Volumes confirmed by bank reference.' }),
      {
        action: 'Risk overridden',
        detail: 'High to Medium · “Volumes confirmed by bank reference.”',
        summary: 'Changed the risk rating to Medium',
      },
    ],
    [
      'a request for more information, naming what it asks for',
      () =>
        infoRequestedEvent(LAMBDA, [
          { section: 'Documents', field: 'proofOfAddress' },
          { section: 'People', field: 'daniel.dateOfBirth' },
        ]),
      {
        action: 'Information requested',
        detail: '2 items · proof of address, Daniel Osei’s date of birth',
        summary: 'Asked the client for 2 items',
      },
    ],
    [
      'a resubmission, naming what changed',
      () => resubmittedEvent(LAMBDA, [{ section: 'Business profile', field: 'monthlyVolume' }]),
      {
        action: 'Client resubmitted',
        detail: '1 field changed · Business profile · Expected monthly volume',
        summary: 'Resubmitted the application',
      },
    ],
    [
      'a resubmission that changed nothing',
      () => resubmittedEvent(LAMBDA, []),
      { action: 'Client resubmitted', detail: 'Nothing changed', summary: 'Resubmitted the application' },
    ],
    [
      'a rejection, with its reason and internal note',
      () => rejectedEvent('Prohibited business', 'Sells weapons parts.'),
      {
        action: 'Rejected',
        detail: 'Prohibited business · “Sells weapons parts.”',
        summary: 'Rejected the application',
      },
    ],
  ]

  it.each(EVENTS)('%s', (_action, build, expected) => {
    // Act
    const event = build()

    // Assert
    expect(event).toEqual(expected)
  })
})

describe('an approval', () => {
  it('that decides the case says the rating it was approved at, and the decision note', () => {
    // Act
    const event = approvedEvent({ risk: 'Low', given: [{ by: NADIA, note: 'All clear.' }], needed: 1 })

    // Assert
    expect(event).toEqual({
      action: 'Approved',
      detail: 'Low risk · “All clear.”',
      summary: 'Approved the application',
    })
  })

  it('that is the first of two waits for a lead', () => {
    // Act
    const event = approvedEvent({ risk: 'High', given: [{ by: OWEN, note: 'Checked.' }], needed: 2 })

    // Assert
    expect(event).toEqual({
      action: 'Approved',
      detail: 'First approval (High risk) · “Checked.”',
      summary: 'Gave the first of two approvals',
    })
  })

  it('that is the second says who gave the first (canvas CmpAudit)', () => {
    // Act
    const event = approvedEvent({
      risk: 'High',
      given: [
        { by: OWEN, note: 'Checked.' },
        { by: NADIA, note: 'Agreed.' },
      ],
      needed: 2,
    })

    // Assert
    expect(event).toEqual({
      action: 'Approved',
      detail: 'Second approval (High risk) · first by Owen Price · “Agreed.”',
      summary: 'Approved the application',
    })
  })
})

describe('checks', () => {
  it('make one entry per section and verdict, naming the fields, verified before flagged', () => {
    // Arrange
    const checks = [
      verified('Company details', 'legalName'),
      flagged('Company details', 'registeredAddress'),
      verified('Company details', 'companyNumber'),
      verified('Documents', 'incorporation'),
    ]

    // Act
    const events = checkEvents(LAMBDA, checks)

    // Assert
    expect(events).toEqual([
      {
        action: 'Field verified',
        detail: 'Company details · Legal name, Company number',
        summary: 'Verified Legal name, Company number',
      },
      {
        action: 'Field verified',
        detail: 'Documents · Certificate of incorporation',
        summary: 'Verified Certificate of incorporation',
      },
      {
        action: 'Field flagged',
        detail: 'Company details · Registered address',
        summary: 'Flagged Registered address',
      },
    ])
  })

  it('name a person’s detail with whose it is', () => {
    // Arrange
    const ref: FieldRef = { section: 'People', field: 'daniel.nationality' }

    // Act
    const [event] = checkEvents(LAMBDA, [verified(ref.section, ref.field)])

    // Assert
    expect(event.detail).toBe('People · Daniel Osei’s nationality')
  })
})
