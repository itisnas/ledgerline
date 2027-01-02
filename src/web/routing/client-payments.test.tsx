import { screen, waitFor, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { ACME } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'

const server = startMockServer()

const PAYMENTS = `/entities/${ACME}/payments`

/** The page, at the address a link to it holds. */
const setup = (search = '') => startApp(`${PAYMENTS}${search}`)

describe('the Payments page’s address', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('opens the tab its link names', async () => {
    // Act
    setup('?tab=failed')

    // Assert
    expect(await screen.findByRole('table', { name: 'Failed' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Failed 3', selected: true })).toBeTruthy()
  })

  it('keeps the page you turn to, and starts the next tab from its first', async () => {
    // Arrange
    const { user, address } = setup()
    await user.click(await screen.findByRole('button', { name: 'Next page' }))
    await waitFor(() => expect(address()).toBe(`${PAYMENTS}?page=2`))

    // Act
    await user.click(screen.getByRole('tab', { name: 'Drafts 2' }))

    // Assert
    expect(await screen.findByText('Showing 1–2 of 2')).toBeTruthy()
    expect(address()).toBe(`${PAYMENTS}?tab=drafts`)
  })

  it.each([
    { row: 'Northwind Traders Ltd', sheet: 'Payment PAY-10482' },
    { row: '22 payments in BATCH-2207', sheet: 'Batch BATCH-2207' },
  ])('opens $sheet from its row, and gives focus back to it on closing', async ({ row, sheet }) => {
    // Arrange
    const { user, address } = setup('?tab=awaitingApproval')
    const link = await screen.findByRole('link', { name: row })
    await user.click(link)
    const dialog = await screen.findByRole('dialog', { name: sheet })

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Close' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(link))
    expect(address()).toBe(`${PAYMENTS}?tab=awaitingApproval`)
  })

  it('asks for a payment while the pointer rests on its row, before it is pressed', async () => {
    // Arrange
    const asked = vi.fn()
    server.use(http.get(api(endpoints.entityPayment.path), ({ params }) => asked(params.paymentId)))
    const { user } = setup()

    // Act
    await user.hover(await screen.findByRole('link', { name: 'Northwind Traders Ltd' }))

    // Assert
    await waitFor(() => expect(asked).toHaveBeenCalledExactlyOnceWith('PAY-10482'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens every payment when a link names no tab or page there is', async () => {
    // Act
    setup('?tab=lost&page=-1')

    // Assert
    expect(await screen.findByRole('table', { name: 'All payments' })).toBeTruthy()
  })

  it('shows the page’s frame while the entity is still on its way', async () => {
    // Arrange: the entities never arrive.
    server.use(http.get(api(endpoints.entities.path), () => delay('infinite')))

    // Act
    setup()

    // Assert
    const loading = await screen.findByRole('region', { name: 'Loading payments', busy: true })
    expect(within(loading).getByRole('heading', { level: 1, name: 'Payments' })).toBeTruthy()
  })
})
