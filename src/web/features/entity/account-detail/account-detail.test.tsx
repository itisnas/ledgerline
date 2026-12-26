import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { DELTA_MAIN, EPSILON_CLIENT_MONEY, THETA_MAIN, VENDORS } from '@/server/seeds/account-ids'
import { ACME, DELTA, EPSILON, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { EntityAccess } from '@/web/components/access'
import { Toaster } from '@/web/components/toaster'
import { AccountDetail } from './account-detail'
import { DEFAULT_DETAILS } from './details-tab'

const server = startMockServer()

afterEach(() => {
  vi.restoreAllMocks()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

/** The page as its route shows it: the details' tab in the address, changed by the page. */
function Account({ entityId, accountId }: { entityId: string; accountId: string }) {
  const [detailsTab, setDetailsTab] = useState(DEFAULT_DETAILS)

  return (
    <AccountDetail entityId={entityId} accountId={accountId} detailsTab={detailsTab} onDetailsTab={setDetailsTab} />
  )
}

// As the entity layout draws it: inside the entity's access, with the app's toasts.
const renderAccount = (entityId = ACME, accountId = VENDORS) =>
  renderApp(
    <>
      <EntityAccess entityId={entityId}>
        <Account entityId={entityId} accountId={accountId} />
      </EntityAccess>
      <Toaster />
    </>,
  )

const rowsOf = async (name: string) =>
  within(await screen.findByRole('table', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)

describe('Account detail (canvas AccountDetail)', () => {
  it('heads the page with the account, its balance estimate and what you can do with it', async () => {
    // Act
    const { container } = renderAccount()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Vendors' })).toBeDefined()
    expect(await screen.findByText('1,245,987.50')).toBeDefined()
    const header = within(screen.getByRole('region', { name: 'Vendors' }))
    const actions = [...header.getAllByRole('link'), ...header.getAllByRole('button')]
      .sort((first, second) => (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map((action) => action.getAttribute('aria-label') ?? action.textContent)
    expect(actions).toEqual(['Send payment', 'Transfer', 'Convert', 'Download statement'])
    await expectNoAxeViolations(container)
  })

  it('says an inactive entity’s account is inactive', async () => {
    // Act
    renderAccount(DELTA, DELTA_MAIN)

    // Assert
    const header = within(await screen.findByRole('region', { name: 'Main account' }))
    expect(header.getByText('Inactive')).toBeDefined()
    expect(header.queryByText('Active')).toBeNull()
  })

  it('lists each balance: available, pending and what that leaves', async () => {
    // Act
    renderAccount()

    // Assert
    const rows = await rowsOf('Balances')
    expect(rows[0]).toMatch(/^GBPPound sterling973,698\.16−12,500\.00961,198\.16Convert$/)
    expect(rows[1]).toMatch(/^EUREuro184,250\.00−2,100\.00182,150\.00Convert$/)
    expect(rows[2]).toMatch(/^USDUS dollar96,400\.000\.0096,400\.00Convert$/)
    expect(rows).toHaveLength(5)
  })

  it('shows the International details first', async () => {
    // Act
    renderAccount()

    // Assert
    const details = within(await screen.findByRole('region', { name: 'Account details' }))
    expect(details.getByRole('tab', { name: 'International', selected: true })).toBeDefined()
    expect(details.getByRole('button', { name: 'GB26 LDGR 4012 3456 7890 12, copy IBAN' })).toBeTruthy()
  })

  it('shows the Local details on their tab', async () => {
    // Arrange
    renderAccount()
    const details = within(await screen.findByRole('region', { name: 'Account details' }))

    // Act
    await userEvent.click(details.getByRole('tab', { name: 'Local (UK)' }))

    // Assert
    expect(details.getByRole('button', { name: 'ACME CORP LTD, copy Beneficiary' })).toBeTruthy()
    expect(details.getByRole('button', { name: '40-12-34, copy Sort code' })).toBeTruthy()
    expect(details.getByRole('button', { name: '56789012, copy Account number' })).toBeTruthy()
    expect(details.queryByRole('button', { name: /copy IBAN$/ })).toBeNull()
  })

  it('shares every detail as one block of text', async () => {
    // Arrange
    const user = userEvent.setup()
    renderAccount()
    const details = within(await screen.findByRole('region', { name: 'Account details' }))

    // Act
    await user.click(details.getByRole('button', { name: 'Share details' }))

    // Assert
    expect(await navigator.clipboard.readText()).toBe(
      [
        'Beneficiary: ACME CORP LTD',
        'Account number: 56789012',
        'Sort code: 40-12-34',
        'IBAN: GB26 LDGR 4012 3456 7890 12',
        'SWIFT/BIC: LDGRGB2L',
        'Bank: Ledgerline Payments Ltd',
        'Bank address: 1 Ledger Yard, London EC2A 4NE, United Kingdom',
      ].join('\n'),
    )
  })

  it('says so when the details can’t be copied', async () => {
    // Arrange
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Not allowed'))
    renderAccount()
    const details = within(await screen.findByRole('region', { name: 'Account details' }))

    // Act
    await user.click(details.getByRole('button', { name: 'Share details' }))

    // Assert
    expect(await screen.findByText('We couldn’t copy the details. Copy them one at a time.')).toBeDefined()
  })

  it('lists the account’s own transactions, the latest first', async () => {
    // Act
    renderAccount()

    // Assert
    const rows = await rowsOf('Transactions in Vendors')
    expect(rows).toHaveLength(16)
    expect(rows[0]).toMatch(/Trade TRD-5521 · Sell GBPFX sellTRD-5521−50,000\.00GBP$/)
    expect(rows[1]).toMatch(/Trade TRD-5521 · Buy USDFX buyTRD-5521\+63,580\.00USD$/)
  })

  it('filters its transactions on the Transactions page, already narrowed to the account', async () => {
    // Act
    renderAccount()

    // Assert
    const panel = within(await screen.findByRole('region', { name: 'Transactions in Vendors' }))
    const filters = panel.getByRole('link', { name: 'Filters, on the Transactions page' })
    expect(filters.getAttribute('href')).toBe(`/entities/${ACME}/transactions?account=${VENDORS}`)
  })

  it('exports the account’s own transactions', async () => {
    // Arrange
    let made: Blob | MediaSource = new Blob()
    vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
      made = file

      return 'blob:ledger'
    })
    const save = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderAccount()
    await rowsOf('Transactions in Vendors')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    expect(save).toHaveBeenCalledOnce()
    const lines = made instanceof Blob ? (await made.text()).split('\r\n') : []
    expect(lines).toHaveLength(17)
    expect(lines.slice(1).every((line) => line.includes(',Vendors,'))).toBe(true)
  })

  it('while the transactions load, their panel is marked busy and the rest of the page shows', async () => {
    // Arrange: the transactions never arrive.
    server.use(http.get(api(endpoints.entityTransactions.path), () => delay('infinite')))

    // Act
    renderAccount()

    // Assert
    expect(await screen.findByRole('region', { name: 'Transactions in Vendors', busy: true })).toBeDefined()
    expect(await rowsOf('Balances')).toHaveLength(5)
    expect(screen.queryByText('No transactions yet')).toBeNull()
  })

  it('says when an account has no transactions yet', async () => {
    // Act
    renderAccount(THETA, THETA_MAIN)

    // Assert
    expect(await screen.findByText('No transactions yet')).toBeDefined()
  })

  it('keeps failing transactions to their panel, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityTransactions.path), () => unavailable('Down')))

    // Act
    renderAccount()

    // Assert
    expect((await screen.findByRole('alert')).textContent).toMatch(/^We couldn’t load the transactions\.Retry$/)
    expect(await rowsOf('Balances')).toHaveLength(5)
  })

  it('disables what a Viewer can’t do, saying why', async () => {
    // Act
    renderAccount(EPSILON, EPSILON_CLIENT_MONEY)

    // Assert
    const send = await screen.findByRole('button', {
      name: 'Send payment',
      description: 'Your role (Viewer) can’t make payments.',
    })
    expect(send.getAttribute('aria-disabled')).toBe('true')
  })
})
