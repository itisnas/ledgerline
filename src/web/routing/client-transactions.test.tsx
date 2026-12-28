import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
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

/** The page, at the address a link to it holds. */
const setup = (search = '') => startApp(`${LEDGER}${search}`)

describe('the Transactions page’s address', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('opens the view its link describes', async () => {
    // Act
    setup(`?account=${VENDORS}&currency=GBP`)

    // Assert
    expect(await screen.findByRole('columnheader', { name: 'Running balance' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Account: Vendors' })).toBeTruthy()
  })

  it('keeps what you filter and open, so the view can be shared', async () => {
    // Arrange
    const { user, address } = setup()
    await user.click(await screen.findByRole('button', { name: 'All types' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Payment in' }))

    // Act
    await user.click(await screen.findByRole('button', { name: 'Corvo Logistics GmbH' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Inbound payment' })).toBeTruthy()
    await waitFor(() => expect(address()).toBe(`${LEDGER}?type=Payment+in&line=INB-77120`))
  })

  it('keeps every filter chosen while the ledger is still on its way', async () => {
    // Arrange
    server.use(http.get(api('/entities/:id/transactions'), () => delay('infinite')))
    const { user, address } = setup()
    await user.type(await screen.findByRole('searchbox', { name: 'Search description or reference' }), 'corvo')

    // Act
    await user.click(screen.getByRole('button', { name: 'All types' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Payment in' }))

    // Assert
    expect(await screen.findByRole('button', { name: 'Type: Payment in' })).toBeTruthy()
    expect(address()).toBe(`${LEDGER}?q=corvo&type=Payment+in`)
  })

  it('names the page at once, while a filtered link waits for the ledger', async () => {
    // Arrange
    server.use(http.get(api('/entities/:id/transactions'), () => delay('infinite')))

    // Act
    setup('?type=Fee')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Transactions' })).toBeTruthy()
  })

  it('says at once that a filtered link’s accounts can’t be loaded, however slow the ledger is', async () => {
    // Arrange
    server.use(
      http.get(api('/entities/:id/transactions'), () => delay('infinite')),
      http.get(api('/entities/:id/accounts'), () =>
        HttpResponse.json({ title: 'Refused', status: 400 }, { status: 400 }),
      ),
    )

    // Act
    setup('?type=Fee')

    // Assert
    expect(await screen.findByRole('alert')).toBeTruthy()
  })

  it('drops what a link gets wrong rather than failing the page', async () => {
    // Act
    setup('?currency=XYZ&type=Gift&from=yesterday&page=0')

    // Assert
    expect(await screen.findByText('Showing 1–16 of 30 · newest first')).toBeTruthy()
  })

  it('shows a simulated inbound payment at the top of the ledger', async () => {
    // Arrange
    const { user } = setup()
    await screen.findByRole('table', { name: 'Transactions' })
    await user.click(screen.getByRole('button', { name: 'Demo' }))
    await user.click(await screen.findByRole('button', { name: 'Simulate inbound payment' }))

    // Act
    await user.click(screen.getByRole('button', { name: 'Pay in' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByRole('button', { name: 'Northwind Traders' })).toBeTruthy()
    expect(screen.getByText('Showing 1–16 of 31 · newest first')).toBeTruthy()
  })

  it('never shows the ledger from before a transfer, however slow the new one is', async () => {
    // Arrange: the ledger is seen, then a transfer is made from an account's page.
    const { user } = setup()
    await screen.findByText('Showing 1–16 of 30 · newest first')
    await user.click(screen.getByRole('link', { name: 'Accounts' }))
    await user.click(await screen.findByRole('link', { name: 'Vendors' }))
    await user.click(await screen.findByRole('button', { name: 'Transfer' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Internal transfer' }))
    await user.click(await dialog.findByRole('radio', { name: /^Contractors/ }))
    await user.type(dialog.getByRole('textbox', { name: 'Amount' }), '100')
    await user.type(dialog.getByRole('textbox', { name: 'Reference' }), 'Float')
    await user.click(dialog.getByRole('button', { name: /^Transfer/ }))
    await screen.findByText('Float')
    await waitFor(() => expect(screen.queryByText('Saving…')).toBeNull())
    server.use(http.get(api('/entities/:id/transactions'), () => delay('infinite')))

    // Act
    await user.click(screen.getByRole('link', { name: 'Transactions' }))

    // Assert
    expect(await screen.findByRole('region', { name: 'Transactions', busy: true })).toBeTruthy()
    expect(screen.queryByText(/of 30/)).toBeNull()
  })
})
