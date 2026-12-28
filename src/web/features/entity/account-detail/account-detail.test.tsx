import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { CONTRACTORS, DELTA_MAIN, EPSILON_CLIENT_MONEY, THETA_MAIN, VENDORS } from '@/server/seeds/account-ids'
import { ACME, DELTA, EPSILON, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { watchDownload } from '@/test/watch-download'
import { apiClient } from '@/web/api/client'
import { EntityAccess } from '@/web/components/access'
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

// As the entity layout draws it: inside the entity's access.
function setup(entityId = ACME, accountId = VENDORS) {
  const { user, container } = renderApp(
    <EntityAccess entityId={entityId}>
      <Account entityId={entityId} accountId={accountId} />
    </EntityAccess>,
  )

  const details = async () => within(await screen.findByRole('region', { name: 'Account details' }))
  const rowsOf = async (name: string) => tableRows(await screen.findByRole('table', { name }))

  return { user, container, details, rowsOf }
}

describe('Account detail (canvas AccountDetail)', () => {
  it('heads the page with the account, its balance estimate and what you can do with it', async () => {
    // Act
    const { container } = setup()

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
    setup(DELTA, DELTA_MAIN)

    // Assert
    const header = within(await screen.findByRole('region', { name: 'Main account' }))
    expect(header.getByText('Inactive')).toBeDefined()
    expect(header.queryByText('Active')).toBeNull()
  })

  it('lists each balance: available, pending and what that leaves', async () => {
    // Act
    const { rowsOf } = setup()

    // Assert
    const rows = await rowsOf('Balances')
    expect(rows).toHaveLength(5)
    expect(rows.slice(0, 3)).toEqual([
      {
        Currency: 'GBPPound sterling',
        Available: '973,698.16',
        Pending: '−12,500.00',
        Total: '961,198.16',
        Actions: 'Convert',
      },
      {
        Currency: 'EUREuro',
        Available: '184,250.00',
        Pending: '−2,100.00',
        Total: '182,150.00',
        Actions: 'Convert',
      },
      {
        Currency: 'USDUS dollar',
        Available: '96,400.00',
        Pending: '0.00',
        Total: '96,400.00',
        Actions: 'Convert',
      },
    ])
  })

  it('shows the International details first', async () => {
    // Act
    const { details } = setup()

    // Assert
    const account = await details()
    expect(account.getByRole('tab', { name: 'International', selected: true })).toBeDefined()
    expect(account.getByRole('button', { name: 'GB26 LDGR 4012 3456 7890 12, copy IBAN' })).toBeTruthy()
  })

  it('shows the Local details on their tab', async () => {
    // Arrange
    const { user, details } = setup()
    const account = await details()

    // Act
    await user.click(account.getByRole('tab', { name: 'Local (UK)' }))

    // Assert
    expect(account.getByRole('button', { name: 'ACME CORP LTD, copy Beneficiary' })).toBeTruthy()
    expect(account.getByRole('button', { name: '40-12-34, copy Sort code' })).toBeTruthy()
    expect(account.getByRole('button', { name: '56789012, copy Account number' })).toBeTruthy()
    expect(account.queryByRole('button', { name: /copy IBAN$/ })).toBeNull()
  })

  it('shares every detail as one block of text', async () => {
    // Arrange
    const { user, details } = setup()
    const account = await details()

    // Act
    await user.click(account.getByRole('button', { name: 'Share details' }))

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
    const { user, details } = setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Not allowed'))
    const account = await details()

    // Act
    await user.click(account.getByRole('button', { name: 'Share details' }))

    // Assert
    expect(await screen.findByText('We couldn’t copy the details. Copy them one at a time.')).toBeDefined()
  })

  it('lists the account’s own transactions, the latest first', async () => {
    // Act
    const { rowsOf } = setup()

    // Assert
    const rows = await rowsOf('Transactions in Vendors')
    expect(rows).toHaveLength(16)
    expect(rows[0]).toMatchObject({
      Description: 'Trade TRD-5521 · Sell GBP',
      Type: 'FX sell',
      Reference: 'TRD-5521',
      Amount: '−50,000.00GBP',
    })
    expect(rows[1]).toMatchObject({
      Description: 'Trade TRD-5521 · Buy USD',
      Type: 'FX buy',
      Reference: 'TRD-5521',
      Amount: '+63,580.00USD',
    })
  })

  it('lists only the latest 25 of a longer ledger, with a way to the rest', async () => {
    // Arrange: ten more than Vendors' 16.
    for (let made = 1; made <= 10; made += 1) {
      await apiClient.send(endpoints.internalTransfer, {
        fromAccountId: VENDORS,
        toAccountId: CONTRACTORS,
        currency: 'GBP',
        amount: 1_00,
        reference: `Float ${made}`,
      })
    }

    // Act
    const { rowsOf } = setup()

    // Assert
    expect(await rowsOf('Transactions in Vendors')).toHaveLength(25)
    expect(screen.getByRole('link', { name: 'View all' }).getAttribute('href')).toBe(
      `/entities/${ACME}/transactions?account=${VENDORS}`,
    )
  })

  it('filters its transactions on the Transactions page, already narrowed to the account', async () => {
    // Act
    setup()

    // Assert
    const panel = within(await screen.findByRole('region', { name: 'Transactions in Vendors' }))
    const filters = panel.getByRole('link', { name: 'Filters, on the Transactions page' })
    expect(filters.getAttribute('href')).toBe(`/entities/${ACME}/transactions?account=${VENDORS}`)
  })

  it('exports the account’s own transactions', async () => {
    // Arrange
    const saved = watchDownload()
    const { user, rowsOf } = setup()
    await rowsOf('Transactions in Vendors')

    // Act
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))

    // Assert
    const { rows: lines } = await saved()
    expect(lines).toHaveLength(17)
    expect(lines?.slice(1).every((line) => line.includes(',Vendors,'))).toBe(true)
  })

  it('says when an account has no transactions yet', async () => {
    // Act
    setup(THETA, THETA_MAIN)

    // Assert
    expect(await screen.findByText('No transactions yet')).toBeDefined()
  })

  it('keeps failing transactions to their panel, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityTransactions.path), () => unavailable('Down')))

    // Act
    const { rowsOf } = setup()

    // Assert
    expect((await screen.findByRole('alert')).textContent).toMatch(/^We couldn’t load the transactions\.Retry$/)
    expect(await rowsOf('Balances')).toHaveLength(5)
  })

  it('disables what a Viewer can’t do, saying why', async () => {
    // Act
    setup(EPSILON, EPSILON_CLIENT_MONEY)

    // Assert
    const send = await screen.findByRole('button', {
      name: 'Send payment',
      description: 'Your role (Viewer) can’t make payments.',
    })
    expect(send.getAttribute('aria-disabled')).toBe('true')
  })
})
