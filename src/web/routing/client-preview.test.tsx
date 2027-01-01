import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { api } from '@/server/http'
import { ACME, KAPPA, LAMBDA, MU } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { mainNav } from '@/test/landmarks'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { signal } from '@/test/signal'
import { startApp } from '@/test/start-app'
import { tableRows } from '@/test/table-rows'

const server = startMockServer()

/** The app on Mu Trading's preview, unless another page is named. */
function setup(path = `/entities/${MU}`) {
  const { user, address } = startApp(path)

  /** The banner, once it says this is Mu Trading's preview. */
  const banner = async () => {
    const region = await screen.findByRole('region', { name: 'Preview' })
    expect(region.textContent).toContain(
      'Preview · Mu Trading isn’t live yet. This is what you’ll be able to do once compliance approves your application.',
    )

    return region
  }
  const rowsOf = async (list: string) =>
    within(await screen.findByRole('list', { name: list }))
      .getAllByRole('listitem')
      .map((row) => row.textContent)

  return { user, address, banner, rowsOf }
}

describe('the banking preview (canvas EntityMu, EntityKappa)', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('shows a draft’s dashboard with sample data, each piece tagged Sample', async () => {
    // Act
    const { banner, rowsOf } = setup()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    expect(await banner()).toBeTruthy()
    expect(screen.getByText('Private limited company · In onboarding')).toBeTruthy()
    expect(screen.getByText('128,400.00 GBP')).toBeTruthy()

    const account = within(screen.getByRole('article', { name: 'Main account' }))
    expect(account.getByText('Sample')).toBeTruthy()
    expect(account.getByText('96,200.00')).toBeTruthy()
    expect(account.getByText('Your IBAN is issued when you’re live.')).toBeTruthy()

    expect(await rowsOf('Recent payments')).toEqual([
      'Supplier in GuangzhouSampleLast updated —Completed14,500.00CNY',
      'Retailer in HamburgSampleLast updated —Awaiting approval3,200.00EUR',
      'Freight forwarderSampleLast updated —Processing1,850.00GBP',
    ])
    expect((await rowsOf('Recent trades'))[0]).toBe('Sell GBP • Buy CNYSampleRate 9.1840Settled91,840.00CNY')
    await expectNoAxeViolations(document.body)
  })

  it('shows no bank details, and nothing that copies one', async () => {
    // Act
    setup()
    await screen.findByRole('article', { name: 'Main account' })

    // Assert
    expect(screen.queryByText(/LDGR/)).toBeNull()
    expect(screen.queryByRole('button', { name: /copy/i })).toBeNull()
  })

  it('keeps New trade and New payment in view, disabled until the entity is live', async () => {
    // Act
    setup()

    // Assert
    for (const name of ['New trade', 'New payment']) {
      const action = await screen.findByRole('button', { name, description: 'Available once Mu Trading is live' })
      expect(action.getAttribute('aria-disabled')).toBe('true')
    }
  })

  it.each([
    ['a draft', MU, 'Continue application', 'Your application · 2 of 7 sections complete', /^Next: Company details\./],
    [
      'an application sent back',
      LAMBDA,
      'Continue application',
      'Your application · more information needed',
      /^Resolve 2 requests from compliance, then resubmit your application\.$/,
    ],
    [
      'an application in review',
      KAPPA,
      'View application status',
      'Your application · in compliance review',
      /^Submitted 08\/12\/26\. Banking unlocks when compliance approves your application\.$/,
    ],
  ])('says where %s has got to, and leads back to it', async (_status, id, action, title, next) => {
    // Act
    setup(`/entities/${id}`)

    // Assert
    const card = within(await screen.findByRole('region', { name: title }))
    expect(await card.findByText(next)).toBeTruthy()
    const links = screen.getAllByRole('link', { name: action })
    expect(links.map((link) => link.getAttribute('href'))).toEqual([`/onboarding/${id}`, `/onboarding/${id}`])
  })

  it('marks the entity as a preview in the sidebar, and locks every banking screen but the dashboard', async () => {
    // Act
    const { banner } = setup()
    await banner()

    // Assert
    const nav = await mainNav()
    expect(nav.getByRole('button', { name: 'Mu Trading, Preview, In onboarding, switch entity' })).toBeTruthy()
    expect(nav.getByRole('link', { name: 'Dashboard' })).toBeTruthy()
    expect(nav.getAllByRole('img', { name: 'Locked in preview' })).toHaveLength(9)
    expect(nav.getByRole('link', { name: 'Payments Locked in preview' })).toBeTruthy()
  })

  it('locks nothing for a live entity', async () => {
    // Act
    setup(`/entities/${ACME}`)
    await screen.findByRole('heading', { level: 1, name: 'Acme Corp' })

    // Assert
    const nav = await mainNav()
    expect(nav.queryByRole('img', { name: 'Locked in preview' })).toBeNull()
    expect(screen.queryByText(/isn’t live yet/)).toBeNull()
  })

  it('shows the sample accounts on the Accounts page, findable by name, with no way to request one', async () => {
    // Arrange
    const { user, banner } = setup(`/entities/${MU}/accounts`)
    await screen.findByRole('article', { name: 'Main account' })

    // Act
    await user.type(screen.getByRole('searchbox', { name: 'Search accounts or IBANs' }), 'supp')

    // Assert
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Main account' })).toBeNull())
    expect(screen.getByRole('article', { name: 'Suppliers' })).toBeTruthy()
    expect(await banner()).toBeTruthy()
    const request = screen.getByRole('button', {
      name: 'Request virtual IBAN',
      description: 'Available once Mu Trading is live',
    })
    expect(request.getAttribute('aria-disabled')).toBe('true')
  })

  it('shows sample transactions in the real table, with no bank details, and nothing to filter or export', async () => {
    // Act
    const { banner } = setup(`/entities/${MU}/transactions`)

    // Assert
    const table = within(await screen.findByRole('table', { name: 'Transactions' }))
    const rows = table.getAllByRole('row').slice(1)
    expect(rows.map((row) => row.textContent)).toEqual([
      'SampleRetailer in HamburgPayment inMain accountINV-0012+18,500.00EUR',
      'SampleSupplier in GuangzhouPayment outSuppliersPO-1184−14,500.00CNY',
      'SampleTransfer to SuppliersInternal transferMain accountDecember float−5,000.00GBP',
      'SampleMonthly account feeFeeMain accountFEE-2026-11−25.00GBP',
    ])
    expect(table.queryByRole('button')).toBeNull()
    expect(await banner()).toBeTruthy()
    expect(screen.queryByText(/LDGR/)).toBeNull()
    for (const name of ['Export CSV', 'All accounts', 'All currencies', 'All types', 'Any date']) {
      const action = screen.getByRole('button', { name, description: 'Available once Mu Trading is live' })
      expect(action.getAttribute('aria-disabled')).toBe('true')
    }
    await expectNoAxeViolations(document.body)
  })

  it('shows sample payments in the real table, with no bank details, and nothing to export or make', async () => {
    // Act
    const { banner } = setup(`/entities/${MU}/payments`)

    // Assert
    const table = await screen.findByRole('table', { name: 'Payments' })
    expect(tableRows(table)).toEqual([
      {
        ID: 'Sample',
        Payee: 'Supplier in Guangzhou',
        'IBAN or account': '—',
        Amount: '14,500.00CNY',
        Address: 'GuangzhouCN',
        'From → To': 'SuppliersGBP → CNY',
        Reference: 'PO-1184',
        Status: 'Completed',
        Created: '—',
      },
      expect.objectContaining({ Payee: 'Retailer in Hamburg', Status: 'Awaiting approval' }),
      expect.objectContaining({ Payee: 'Freight forwarder', Status: 'Processing' }),
    ])
    expect(within(table).queryByRole('button')).toBeNull()
    expect(await banner()).toBeTruthy()
    for (const name of ['Export CSV', 'Bulk upload', 'New payment']) {
      const action = screen.getByRole('button', { name, description: 'Available once Mu Trading is live' })
      expect(action.getAttribute('aria-disabled')).toBe('true')
    }
    await expectNoAxeViolations(document.body)
  })

  it('says so when no sample account matches the search', async () => {
    // Act
    setup(`/entities/${MU}/accounts?q=zzz`)

    // Assert
    expect(await screen.findByText('No accounts match “zzz”.')).toBeTruthy()
  })

  it('starts a page that isn’t built yet with the banner too', async () => {
    // Act
    const { banner } = setup(`/entities/${MU}/trades`)

    // Assert
    expect(await screen.findByText('Coming soon')).toBeTruthy()
    expect(await banner()).toBeTruthy()
  })

  it('opens from the application’s “Explore what you’ll get”', async () => {
    // Arrange
    const { user, address, banner } = setup(`/onboarding/${MU}`)

    // Act
    await user.click(await screen.findByRole('link', { name: 'Explore what you’ll get' }))

    // Assert
    expect(await banner()).toBeTruthy()
    expect(address()).toBe(`/entities/${MU}`)
  })

  it('opens from an application whose shell is still loading', async () => {
    // Arrange
    const entitiesReady = signal()
    server.use(http.get(api('/entities'), () => entitiesReady.promise))
    const { user, banner } = setup(`/onboarding/${MU}`)

    // Act: leave while the entities, which both pages show, are on their way.
    await user.click(await screen.findByRole('link', { name: 'Explore what you’ll get' }))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Explore what you’ll get' })).toBeNull())
    entitiesReady.resolve()

    // Assert
    expect(await banner()).toBeTruthy()
  })
})
