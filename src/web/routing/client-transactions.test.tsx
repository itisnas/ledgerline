import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { api } from '@/server/http'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'

const server = startMockServer()

const LEDGER = `/entities/${ACME}/transactions`

describe('the Transactions page’s address', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('opens the view its link describes', async () => {
    // Act
    startApp(`${LEDGER}?account=${VENDORS}&currency=GBP`)

    // Assert
    expect(await screen.findByRole('columnheader', { name: 'Running balance' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Account: Vendors' })).toBeTruthy()
  })

  it('keeps what you filter and open, so the view can be shared', async () => {
    // Arrange
    const app = startApp(LEDGER)
    await userEvent.click(await screen.findByRole('button', { name: 'All types' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Payment in' }))

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Corvo Logistics GmbH' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Inbound payment' })).toBeTruthy()
    await waitFor(() => expect(app.address()).toBe(`${LEDGER}?type=Payment+in&line=INB-77120`))
  })

  it('keeps every filter chosen while the ledger is still on its way', async () => {
    // Arrange
    server.use(http.get(api('/entities/:id/transactions'), () => delay('infinite')))
    const app = startApp(LEDGER)
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search description or reference' }), 'corvo')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'All types' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Payment in' }))

    // Assert
    expect(await screen.findByRole('button', { name: 'Type: Payment in' })).toBeTruthy()
    expect(app.address()).toBe(`${LEDGER}?q=corvo&type=Payment+in`)
  })

  it('names the page at once, while a filtered link waits for the ledger', async () => {
    // Arrange
    server.use(http.get(api('/entities/:id/transactions'), () => delay('infinite')))

    // Act
    startApp(`${LEDGER}?type=Fee`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Transactions' })).toBeTruthy()
  })

  it('drops what a link gets wrong rather than failing the page', async () => {
    // Act
    startApp(`${LEDGER}?currency=XYZ&type=Gift&from=yesterday&page=0`)

    // Assert
    expect(await screen.findByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
  })

  it('shows a simulated inbound payment at the top of the ledger', async () => {
    // Arrange
    startApp(LEDGER)
    await screen.findByRole('table', { name: 'Transactions' })
    await userEvent.click(screen.getByRole('button', { name: 'Demo' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Simulate inbound payment' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Pay in' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByRole('button', { name: 'Northwind Traders' })).toBeTruthy()
    expect(screen.getByText('Showing 1–16 of 31 · newest first')).toBeTruthy()
  })
})
