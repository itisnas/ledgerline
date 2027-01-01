import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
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
  type SignUpRequest,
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
  signIn: { email: DEMO_EMAIL.andrew, password: DEMO_PASSWORD },
  verifyCode: { code: '000000' },
  signUp: {
    name: 'Priya Shah',
    email: 'priya@example.com',
    phone: '+44 7700 900318',
    password: DEMO_PASSWORD,
    acceptedTerms: true,
  } satisfies SignUpRequest,
  verifyEmail: { code: '000000' },
  sendResetLink: { email: DEMO_EMAIL.andrew },
  switchDemoMode: { mode: 'compliance' },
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

const namesWhere = (matches: (endpoint: AnyEndpoint) => boolean) =>
  Object.keys(endpoints)
    .filter((name): name is EndpointName => name in endpoints)
    .filter((name) => matches(endpoints[name]))

const isPublic = ({ access }: AnyEndpoint) => access === 'public'
const isForCompliance = ({ access }: AnyEndpoint) => access === 'compliance'

/**
 * Its path names one entity or application, which only the client who owns it may reach. An endpoint that names one in its
 * body has its own test for someone else's.
 */
const isForTheOwner = ({ access, path }: AnyEndpoint) => access === 'signed_in' && path.includes('/:')

/** It changes an application, which its owner may do only while compliance doesn't have it. */
const isEditing = ({ method, path }: AnyEndpoint) => method !== 'GET' && path.startsWith('/applications/:id')

/** What `name` answers, asked about the entity or application `id`. */
function ask(name: EndpointName, id: string) {
  const endpoint: AnyEndpoint = endpoints[name]
  const path = endpoint.path.replace(':id', id).replace(':personId', 'nobody')
  const query = endpoint.query ? '?q=mutrade' : ''

  return sendRaw(endpoint.method, path + query, endpoint.body && (BODY[name] ?? {}), endpoint.versioned && etagOf(1))
}

/** An entity with banking for the banking endpoints, and an application for the rest. */
const andrews = (name: EndpointName) => (endpoints[name].path.startsWith('/entities') ? ACME : MU)

it('the compliance console’s endpoints, and no others, are for compliance staff', () => {
  // Act
  const forCompliance = namesWhere(isForCompliance)

  // Assert
  expect(forCompliance).toEqual(namesWhere(({ path }) => path.startsWith('/compliance/')))
})

describe('signed out', () => {
  it.each(namesWhere(isPublic))('%s never asks who is calling', async (name) => {
    // Act
    const response = await ask(name, MU)

    // Assert: not a 400 either, which would come before anyone is turned away.
    expect(response.status).not.toBe(400)
    expect(await response.json()).not.toMatchObject({ code: 'signed_out' })
  })

  it.each(namesWhere((endpoint) => !isPublic(endpoint)))('%s is refused (401)', async (name) => {
    // Act
    const response = await ask(name, andrews(name))

    // Assert
    expect(response.status).toBe(401)
    // Named, so a 401 for something else (no code waiting) can't pass for this one.
    expect(await response.json()).toMatchObject({ code: 'signed_out' })
  })
})

describe('a client', () => {
  it.each(namesWhere(isForTheOwner))(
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

  it.each(namesWhere(isEditing))('can’t use %s while compliance has the application (409)', async (name) => {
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

    it.each(namesWhere(isForCompliance))('is refused %s (403), and nothing changes', async (name) => {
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
