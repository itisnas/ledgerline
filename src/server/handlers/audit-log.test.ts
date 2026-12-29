import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type AuditAsked } from '@/contract'
import { claim } from '@/test/compliance-calls'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { ANDREW_ID, OWEN } from '../seeds/user-ids'

startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.nadia))

const auditPage = (asked: AuditAsked = {}) => apiClient.get(endpoints.complianceAudit, undefined, { ...asked })

describe('asking for the audit log', () => {
  it('answers a page of every case’s entries together, the newest first', async () => {
    // Arrange
    await claim('omicron')

    // Act
    const { items, page, pageSize, total } = await auditPage()

    // Assert
    expect(items[0]).toMatchObject({ action: 'Claimed', entityName: 'Omicron Freight' })
    expect([page, pageSize, items.length]).toEqual([1, 25, 25])
    expect(total).toBeGreaterThan(25)
    expect(items.map(({ at }) => at)).toEqual(
      items
        .map(({ at }) => at)
        .toSorted()
        .toReversed(),
    )
  })

  it('turns the whole log round for the oldest first, not only the page', async () => {
    // Arrange
    const { total } = await auditPage()
    const { items: last } = await auditPage({ page: total, pageSize: 1 })

    // Act
    const { items } = await auditPage({ sort: 'at', pageSize: 1 })

    // Assert
    expect(items).toEqual(last)
  })

  it('filters every entry before it takes the page', async () => {
    // Act
    const { items, ...page } = await auditPage({ action: 'Rejected', page: 2, pageSize: 1 })

    // Assert
    expect(page).toEqual({ page: 2, pageSize: 1, total: 3 })
    expect(items.map(({ action }) => action)).toEqual(['Rejected'])
  })

  it.each([
    ['a filter there isn’t', 'who=Owen+Price', 'query'],
    ['an action there isn’t', 'action=Deleted', 'action'],
    ['an order there isn’t', 'sort=by', 'sort'],
    ['a day there isn’t', 'from=yesterday', 'from'],
  ])('refuses %s (400), naming it, rather than answer with the wrong entries', async (_, query, named) => {
    // Act
    const response = await sendRaw('GET', `/compliance/audit?${query}`)

    // Assert
    expect(response.status).toBe(400)
    expect(Object.keys((await response.json()).errors)).toEqual([named])
  })
})

describe('asking who is in the audit log', () => {
  it('names the clients who submitted as well as the team', async () => {
    // Act
    const people = await apiClient.get(endpoints.complianceAuditPeople)

    // Assert
    expect(people).toEqual(expect.arrayContaining([{ id: ANDREW_ID, name: 'Andrew Mensah' }, OWEN]))
  })
})
