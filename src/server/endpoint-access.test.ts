import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEMO_EMAIL,
  endpoints,
  etagOf,
  type AnyEndpoint,
  type InternalTransfer,
  type OverrideRiskRequest,
  type PersonDetails,
  type RejectRequest,
  type RequestSubAccount,
  type RequestVirtualIban,
  type ResolveHitRequest,
  type SimulateInbound,
} from '@/contract'
import { ACME, KAPPA, MU } from '@/server/seeds/entity-ids'
import { VENDORS } from '@/server/seeds/account-ids'
import { read } from '@/server/store/db'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { OWEN } from './seeds/user-ids'

startMockServer()

type EndpointName = keyof typeof endpoints

/** Whose data an endpoint answers with or changes, which decides who is turned away. */
type Audience =
  /** Works signed out: signing in and up, the health check and the presenter's controls. */
  | 'anyone'
  /** Any signed-in user. */
  | 'signed in'
  /** The client who owns the entity or application in its path. */
  | 'owner'
  /** As `owner`, and only while the application isn't with compliance. */
  | 'owner, editing'
  | 'compliance'

/**
 * Who each endpoint is for. A new endpoint doesn't compile until it's here. Look twice at `anyone`: nothing below checks
 * it.
 */
const AUDIENCE: Record<EndpointName, Audience> = {
  signIn: 'anyone',
  mfaChallenge: 'anyone',
  verifyCode: 'anyone',
  signOut: 'anyone',
  signUp: 'anyone',
  emailChallenge: 'anyone',
  verifyEmail: 'anyone',
  resendEmailCode: 'anyone',
  sendResetLink: 'anyone',
  health: 'anyone',
  demoHealth: 'anyone',
  updateDemoHealth: 'anyone',
  demoSettings: 'anyone',
  updateDemoSettings: 'anyone',
  switchDemoMode: 'anyone',
  resetDemo: 'anyone',

  me: 'signed in',
  entities: 'signed in',
  activity: 'signed in',
  applications: 'signed in',
  startApplication: 'signed in',
  searchCompaniesHouse: 'signed in',
  subAccountRequests: 'signed in',
  // These name an account or entity in the body, not an entity in the path; their own tests cover someone else's.
  requestSubAccount: 'signed in',
  internalTransfer: 'signed in',
  simulateInbound: 'signed in',

  entityAccounts: 'owner',
  entitySummary: 'owner',
  entityPreview: 'owner',
  entityPayments: 'owner',
  entityPayment: 'owner',
  entityTrades: 'owner',
  entityTransactions: 'owner',
  entityTransaction: 'owner',
  accountStatements: 'owner',
  accountStatement: 'owner',
  entitySubAccounts: 'owner',
  virtualIbanRequests: 'owner',
  requestVirtualIban: 'owner',
  application: 'owner',

  updateApplication: 'owner, editing',
  saveEntityType: 'owner, editing',
  saveCompanyDetails: 'owner, editing',
  saveBusinessProfile: 'owner, editing',
  addPerson: 'owner, editing',
  updatePerson: 'owner, editing',
  removePerson: 'owner, editing',
  sendIdCheck: 'owner, editing',
  saveDocuments: 'owner, editing',
  saveIdentity: 'owner, editing',
  submitIdentity: 'owner, editing',
  saveDeclarations: 'owner, editing',
  submitApplication: 'owner, editing',
  resubmitApplication: 'owner, editing',

  complianceQueue: 'compliance',
  complianceCase: 'compliance',
  checkFields: 'compliance',
  resolveHit: 'compliance',
  overrideRisk: 'compliance',
  requestInfo: 'compliance',
  approveApplication: 'compliance',
  rejectApplication: 'compliance',
  addNote: 'compliance',
  complianceAudit: 'compliance',
  complianceAuditPeople: 'compliance',
  complianceRequests: 'compliance',
  approveRequest: 'compliance',
  rejectRequest: 'compliance',
  complianceReviewers: 'compliance',
  claimApplication: 'compliance',
  assignApplication: 'compliance',
}

const PERSON: PersonDetails = {
  roles: ['signatory'],
  firstName: 'Daniel',
  lastName: 'Osei',
  dateOfBirth: '1988-04-12',
  nationality: 'GB',
  email: 'daniel@example.com',
  mobileCode: '+44',
  mobileNumber: '7700 900123',
  homeAddress: '1 Mill Lane, Leeds, LS1 4AP, United Kingdom',
}

/** A body the contract allows, where `{}` isn't one: a wrong body gets a 400 before anyone is turned away. */
const BODY: Partial<Record<EndpointName, unknown>> = {
  updateApplication: { entityName: 'Omega Foods' },
  addPerson: PERSON,
  updatePerson: PERSON,
  requestVirtualIban: {
    name: 'Treasury',
    purpose: 'treasury_and_reserves',
    currency: 'GBP',
  } satisfies RequestVirtualIban,
  requestSubAccount: {
    entityId: ACME,
    name: 'Acme Labs',
    purpose: 'subsidiary',
    currency: 'GBP',
  } satisfies RequestSubAccount,
  internalTransfer: {
    fromAccountId: VENDORS,
    toAccountId: VENDORS,
    currency: 'GBP',
    amount: 100,
    reference: 'Float',
  } satisfies InternalTransfer,
  simulateInbound: {
    accountId: VENDORS,
    currency: 'GBP',
    amount: 100,
    payer: 'Northwind Traders Ltd',
  } satisfies SimulateInbound,
  checkFields: { checks: [{ section: 'company_details', field: 'website', verdict: 'verified' }] },
  resolveHit: { verdict: 'false_positive', note: 'Another person.' } satisfies ResolveHitRequest,
  overrideRisk: { rating: 'high', reason: 'Cash-heavy customers.' } satisfies OverrideRiskRequest,
  requestInfo: { note: '' },
  approveApplication: { note: 'Everything checks out.' },
  rejectApplication: {
    reason: 'other',
    message: 'We can’t support this business.',
    note: 'Internal.',
  } satisfies RejectRequest,
  addNote: { text: 'Hello' },
  rejectRequest: { reason: 'Not now.' },
  assignApplication: { reviewerId: OWEN.id },
}

const namesFor = (...audiences: Audience[]) =>
  Object.keys(endpoints)
    .filter((name): name is EndpointName => name in endpoints)
    .filter((name) => audiences.includes(AUDIENCE[name]))

/** What `name` answers, asked about the entity or application `id`. */
function ask(name: EndpointName, id: string) {
  const endpoint: AnyEndpoint = endpoints[name]
  const path = endpoint.path.replace(':id', id).replace(':personId', 'nobody')
  const query = endpoint.query ? '?q=mutrade' : ''

  return sendRaw(endpoint.method, path + query, endpoint.body && (BODY[name] ?? {}), endpoint.versioned && etagOf(1))
}

/** An entity with banking for the banking endpoints, and an application for the rest. */
const andrews = (name: EndpointName) => (endpoints[name].path.startsWith('/entities') ? ACME : MU)

describe('signed out', () => {
  it.each(namesFor('signed in', 'owner', 'owner, editing', 'compliance'))('%s is refused (401)', async (name) => {
    // Act
    const response = await ask(name, andrews(name))

    // Assert
    expect(response.status).toBe(401)
  })
})

describe('a client', () => {
  it.each(namesFor('owner', 'owner, editing'))(
    'can’t reach someone else’s through %s, which answers as if it isn’t there (404)',
    async (name) => {
      // Arrange
      await signInAs(DEMO_EMAIL.sam)

      // Act
      const response = await ask(name, andrews(name))

      // Assert
      expect(response.status).toBe(404)
      // Named, so a 404 for something else (no such person, no preview) can't pass for this one.
      const missing = endpoints[name].path.startsWith('/entities') ? 'entity_not_found' : 'application_not_found'
      expect(await response.json()).toMatchObject({ code: missing })
    },
  )

  it.each(namesFor('owner, editing'))('can’t use %s while compliance has the application (409)', async (name) => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const response = await ask(name, KAPPA)

    // Assert
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ code: 'application_not_editable' })
  })

  describe('in the compliance console', () => {
    beforeEach(() => signInAs(DEMO_EMAIL.andrew))

    it.each(namesFor('compliance'))('is refused %s (403), and nothing changes', async (name) => {
      // Arrange
      const before = structuredClone(read())

      // Act
      const response = await ask(name, KAPPA)

      // Assert
      expect(response.status).toBe(403)
      expect(read()).toEqual(before)
    })
  })
})
