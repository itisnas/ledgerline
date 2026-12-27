import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'
import { waitForBackend } from '@/web/api/client'
import { ACME, DELTA, EPSILON, THETA } from '@/server/seeds/entity-ids'

startMockServer()

beforeEach(() => {
  // A loading test leaves the backend never answering.
  waitForBackend(Promise.resolve())
})

const mainNav = async () => within(await screen.findByRole('navigation', { name: 'Main' }))

// The bell counts what the banner and the Approvals badge count, until notifications arrive (slice 6.4).
describe('the client’s bell', () => {
  it('in an entity, counts what waits for your approval there, as the banner and the badge do', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    startApp(`/entities/${ACME}`)

    // Assert
    expect(await screen.findByText(/waiting for your approval/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Notifications, 4 new' })).toBeTruthy()
    expect((await mainNav()).getByRole('link', { name: /^Approvals/ }).textContent).toBe('Approvals4')
  })

  it('across all your entities, counts what waits in every one', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    startApp('/')

    // Assert
    expect(await screen.findByRole('button', { name: 'Notifications, 4 new' })).toBeTruthy()
  })

  it.each([
    ['a Viewer', EPSILON],
    ['an entity with nothing waiting', THETA],
    ['an inactive entity', DELTA],
  ])('shows no count in %s', async (_case, entityId) => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    startApp(`/entities/${entityId}`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy()
  })

  it('shows no count for a client with nothing to approve anywhere', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    startApp('/')

    // Assert
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy()
  })

  it('follows the role Demo controls picks: as a Viewer, nothing waits', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    startApp(`/entities/${ACME}`)
    await screen.findByRole('button', { name: 'Notifications, 4 new' })
    await userEvent.click(screen.getByRole('button', { name: 'Demo' }))
    const roles = within(await screen.findByRole('group', { name: 'Role in Acme Corp' }))

    // Act
    await userEvent.click(roles.getByRole('button', { name: 'Viewer' }))

    // Assert: behind the open Demo controls, so out of the accessibility tree for now
    expect(await screen.findByRole('button', { name: 'Notifications', hidden: true })).toBeTruthy()
  })
})

describe('the console’s Applications badge', () => {
  it('shows no count until the queue is known', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    startApp('/compliance', new Promise<void>(() => {}))

    // Assert
    expect((await mainNav()).getByRole('link', { name: /^Applications/ }).textContent).toBe('Applications')
  })

  it('shows no count once every case is claimed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    startApp('/compliance/applications?tab=unassigned')
    await userEvent.click(
      within(await screen.findByRole('row', { name: /Omicron Freight/ })).getByRole('button', { name: 'Claim' }),
    )
    const sigma = within(await screen.findByRole('row', { name: /Sigma Remit/ }))
    const applications = (await mainNav()).getByRole('link', { name: /^Applications/ })
    await waitFor(() => expect(applications.textContent).toBe('Applications1'))

    // Act
    await userEvent.click(sigma.getByRole('button', { name: 'Claim' }))

    // Assert
    await waitFor(() => expect(applications.textContent).toBe('Applications'))
  })

  it('counts the queue’s unassigned cases, and drops when one is claimed', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    startApp('/compliance/applications?tab=unassigned')
    const omicron = within(await screen.findByRole('row', { name: /Omicron Freight/ }))
    const applications = (await mainNav()).getByRole('link', { name: /^Applications/ })
    await waitFor(() => expect(applications.textContent).toBe('Applications2'))

    // Act
    await userEvent.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    await waitFor(() => expect(applications.textContent).toBe('Applications1'))
  })
})

describe('the console’s Sub-account requests badge', () => {
  it('counts the requests in review, and drops when one is decided', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    startApp('/compliance/requests')
    const approve = await screen.findByRole('button', { name: 'Approve Beta Payroll' })
    const requests = (await mainNav()).getByRole('link', { name: /^Sub-account requests/ })
    await waitFor(() => expect(requests.textContent).toBe('Sub-account requests3'))

    // Act
    await userEvent.click(approve)

    // Assert
    await waitFor(() => expect(requests.textContent).toBe('Sub-account requests2'))
  })
})
