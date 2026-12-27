import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, BETA } from '@/server/seeds/entity-ids'
import { failure } from '@/test/compliance-calls'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

const BETA_PAYROLL = 'sub-beta-payroll'
const TREASURY = 'viban-treasury'
const REASON = 'Payroll needs its own signatory list.'

const queue = () => apiClient.get(endpoints.complianceRequests)
const approve = (id: string) => apiClient.send(endpoints.approveRequest, undefined, { params: { id } })
const reject = (id: string, reason = REASON) => apiClient.send(endpoints.rejectRequest, { reason }, { params: { id } })

/** What Andrew, who asked, sees next. */
const asClient = () => signInAs(DEMO_EMAIL.andrew)

const accountsOf = (id: string) => apiClient.get(endpoints.entityAccounts, undefined, { id })
const summaryOf = (id: string) => apiClient.get(endpoints.entitySummary, undefined, { id })

async function betaPayroll() {
  const entity = (await apiClient.get(endpoints.entities)).find(({ name }) => name === 'Beta Payroll')
  if (!entity) throw new Error('Beta Payroll isn’t one of Andrew’s entities')

  return entity
}

describe('compliance’s requests queue (canvas CmpRequests)', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.nadia))

  it('lists both kinds of request, the newest first, each with the entity that asked', async () => {
    // Act
    const requests = await queue()

    // Assert
    expect(
      requests.map(({ kind, entityName, name, purpose, currency, requestedBy, status }) =>
        [kind, entityName, name, purpose, currency, requestedBy, status].join(' · '),
      ),
    ).toEqual([
      'Sub-account · Beta Industries · Beta Payroll · Payroll · GBP · Andrew Mensah · Pending',
      'Sub-account · Acme Corp · Acme Europe · Subsidiary · EUR · Andrew Mensah · Pending',
      'Virtual IBAN · Acme Corp · Treasury · Treasury and reserves · GBP · Andrew Mensah · Pending',
    ])
  })

  it('keeps a decided request in the list, with its status', async () => {
    // Arrange
    await approve(TREASURY)

    // Act
    const requests = await queue()

    // Assert
    expect(requests.map(({ name, status }) => [name, status])).toEqual([
      ['Beta Payroll', 'Pending'],
      ['Acme Europe', 'Pending'],
      ['Treasury', 'Active'],
    ])
  })
})

describe('approving a request', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.nadia))

  it('opens a sub-account under its parent, run by whoever asked, and takes the request off their list', async () => {
    // Act
    const answer = await approve(BETA_PAYROLL)

    // Assert
    expect(answer).toMatchObject({ kind: 'Sub-account', name: 'Beta Payroll', status: 'Active' })
    await asClient()
    expect(await betaPayroll()).toMatchObject({
      type: 'Sub-account',
      status: 'Active',
      role: 'Administrator',
      parentId: BETA,
      purpose: 'Payroll',
    })
    expect((await apiClient.get(endpoints.subAccountRequests)).map(({ name }) => name)).toEqual(['Acme Europe'])
    expect((await summaryOf(BETA)).subAccountRequests).toBe(0)
  })

  it('gives a sub-account one empty Main account in the currency asked for', async () => {
    // Arrange
    await asClient()
    const { id } = await apiClient.send(
      endpoints.requestSubAccount,
      { name: 'Beta Treasury', purpose: 'Treasury', currency: 'EUR' },
      { params: { id: BETA } },
    )
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await approve(id)

    // Assert
    await asClient()
    const children = await apiClient.get(endpoints.entitySubAccounts, undefined, { id: BETA })
    const opened = children.find(({ name }) => name === 'Beta Treasury')
    const accounts = await accountsOf(opened?.id ?? '')
    expect(accounts).toHaveLength(1)
    expect(accounts[0]).toMatchObject({
      name: 'Main account',
      beneficiary: 'BETA TREASURY',
      currency: 'EUR',
      balances: [{ currency: 'EUR', amount: 0 }],
      transactions: 0,
    })
  })

  it('turns a virtual IBAN into an account of the entity’s, paid under the entity’s own name', async () => {
    // Act
    const answer = await approve(TREASURY)

    // Assert
    expect(answer).toMatchObject({ kind: 'Virtual IBAN', status: 'Active' })
    await asClient()
    expect((await accountsOf(ACME)).at(-1)).toMatchObject({
      name: 'Treasury',
      beneficiary: 'ACME CORP LTD',
      currency: 'GBP',
      balances: [{ currency: 'GBP', amount: 0 }],
    })
    expect(await summaryOf(ACME)).toMatchObject({ accounts: 4, ibanRequests: 0, ibanRequestsInReview: 0 })
  })

  it('gives every account it opens an IBAN of its own', async () => {
    // Arrange
    await approve(BETA_PAYROLL)

    // Act
    await approve(TREASURY)

    // Assert
    await asClient()
    const entities = await apiClient.get(endpoints.entities)
    const accounts = await Promise.all(entities.map(({ id }) => accountsOf(id)))
    const ibans = accounts.flat().map(({ iban }) => iban)
    expect(new Set(ibans).size).toBe(ibans.length)
  })

  it.each([
    [BETA_PAYROLL, 'Sub-account Beta Payroll is now active'],
    [TREASURY, 'Virtual IBAN Treasury is now active'],
  ])('tells the client in Recent activity: %s', async (id, message) => {
    // Act
    await approve(id)

    // Assert
    await asClient()
    expect((await apiClient.get(endpoints.activity))[0]).toMatchObject({ message, tone: 'done' })
  })
})

describe('rejecting a request', () => {
  beforeEach(() => signInAs(DEMO_EMAIL.nadia))

  it('keeps the reason for the client, and opens nothing', async () => {
    // Act
    const answer = await reject(BETA_PAYROLL)

    // Assert
    expect(answer).toMatchObject({ name: 'Beta Payroll', status: 'Rejected', rejectionReason: REASON })
    expect((await queue())[0]).toEqual(answer)
    await asClient()
    expect((await apiClient.get(endpoints.entities)).map(({ name }) => name)).not.toContain('Beta Payroll')
    expect((await apiClient.get(endpoints.activity))[0]).toMatchObject({
      message: 'Compliance rejected the sub-account Beta Payroll',
      tone: 'danger',
    })
  })

  it('keeps a sub-account on the client’s list as Rejected, with the reason', async () => {
    // Act
    await reject(BETA_PAYROLL)

    // Assert
    await asClient()
    expect(await apiClient.get(endpoints.subAccountRequests)).toMatchObject([
      { name: 'Acme Europe', status: 'Pending' },
      { name: 'Beta Payroll', status: 'Rejected', rejectionReason: REASON },
    ])
    expect((await summaryOf(BETA)).subAccountRequests).toBe(1)
  })

  it('keeps a virtual IBAN on the entity’s list as Rejected, no longer in review, and opens no account', async () => {
    // Act
    await reject(TREASURY)

    // Assert
    await asClient()
    expect(await apiClient.get(endpoints.virtualIbanRequests, undefined, { id: ACME })).toMatchObject([
      { name: 'Treasury', status: 'Rejected', rejectionReason: REASON },
    ])
    expect(await summaryOf(ACME)).toMatchObject({ accounts: 3, ibanRequests: 1, ibanRequestsInReview: 0 })
  })

  it('asks for a reason', async () => {
    // Act
    const status = await failure(reject(BETA_PAYROLL, '  '))

    // Assert
    expect(status).toBe(400)
  })
})

describe('any decision on a request', () => {
  it.each([
    ['approval', () => approve(BETA_PAYROLL), 'Approved', 'Beta Industries', 'Sub-account Beta Payroll'],
    ['rejection', () => reject(TREASURY), 'Rejected', 'Acme Corp', `Virtual IBAN Treasury · “${REASON}”`],
  ])('goes in the audit log, under the entity that asked: %s', async (_which, decide, action, entityName, detail) => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await decide()

    // Assert
    const [entry] = await apiClient.get(endpoints.complianceAudit)
    expect(entry).toMatchObject({ action, entityName, detail, by: 'Nadia Karim' })
  })

  it.each([
    ['approved', 'rejected', () => approve(BETA_PAYROLL), () => reject(BETA_PAYROLL)],
    ['approved', 'approved again', () => approve(BETA_PAYROLL), () => approve(BETA_PAYROLL)],
    ['rejected', 'approved', () => reject(BETA_PAYROLL), () => approve(BETA_PAYROLL)],
  ])('is final: once %s, it can’t be %s (409)', async (_first, _then, decide, decideAgain) => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await decide()

    // Act
    const status = await failure(decideAgain())

    // Assert
    expect(status).toBe(409)
  })

  it('is refused with 404 for no such request', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    const status = await failure(approve('nothing'))

    // Assert
    expect(status).toBe(404)
  })

  it.each([
    ['the list', queue],
    ['approving', () => approve(BETA_PAYROLL)],
    ['rejecting', () => reject(BETA_PAYROLL)],
  ])('is for compliance only: a client is refused %s with 403', async (_what, call) => {
    // Arrange
    await asClient()

    // Act
    const status = await failure(call())

    // Assert
    expect(status).toBe(403)
  })
})
