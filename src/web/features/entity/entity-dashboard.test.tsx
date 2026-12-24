import { screen, within } from '@testing-library/react'
import { useSuspenseQuery } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { Suspense } from 'react'
import { delay, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { reset } from '@/server/store/db'
import { SEED_ACCOUNTS } from '@/server/seeds/banking'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { entitiesQuery } from '@/web/api/entities'
import { signInAs } from '@/test/session'
import { formatAmount } from '@/web/lib/money'
import { DashboardLoading, EntityDashboard } from './entity-dashboard'

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.andrew)
})

const renderDashboard = (entityId = 'acme') => renderApp(<EntityDashboard entityId={entityId} />)

const accountCard = async (name: string) => within(await screen.findByRole('article', { name }))

const rowsOf = async (list: string) =>
  within(await screen.findByRole('list', { name: list }))
    .getAllByRole('listitem')
    .map((row) => row.textContent)

describe('Entity dashboard (canvas EntityDash)', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderDashboard()
    await accountCard('Vendors')
    await rowsOf('Recent trades')

    // Assert
    await expectNoAxeViolations(container)
  })

  it('is titled with the entity, its kind and your role', async () => {
    // Act
    renderDashboard()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Acme Corp' })).toBeTruthy()
    expect(screen.getByText('Private limited company · You’re an Administrator')).toBeTruthy()
  })

  it('says what waits for your approval, with a way to review it', async () => {
    // Act
    renderDashboard()

    // Assert
    expect(await screen.findByText('3 payments and 1 bulk batch are waiting for your approval')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Review' }).getAttribute('href')).toBe('/e/acme/approvals')
  })

  it('shows each account’s balance estimate, its currencies and its details', async () => {
    // Act
    renderDashboard()

    // Assert
    const vendors = await accountCard('Vendors')
    expect(vendors.getByText('5 currencies')).toBeTruthy()
    expect(vendors.getByText('1,245,987.50')).toBeTruthy()
    expect(vendors.getByRole('button', { name: 'Copy Vendors IBAN' }).textContent).toMatch(/^GB\d\d LDGR…7890 12$/)
    expect(vendors.getByRole('button', { name: 'Copy Vendors account number' }).textContent).toBe('56789012')
    expect(vendors.getByRole('button', { name: 'Copy Vendors SWIFT/BIC' }).textContent).toBe('LDGRGB2L')
    expect(vendors.getByRole('button', { name: 'Copy Vendors sort code' }).textContent).toBe('40-12-34')
    expect(screen.getByText('4,103,571.70 GBP')).toBeTruthy()
  })

  it('shows the estimates in another currency when asked', async () => {
    // Arrange
    const vendorsInEuros = formatAmount(balanceEstimate(SEED_ACCOUNTS[0].balances, 'EUR'), 'EUR')
    const allInEuros = balanceEstimate(
      SEED_ACCOUNTS.flatMap((account) => account.balances),
      'EUR',
    )
    renderDashboard()
    await accountCard('Vendors')

    // Act
    await userEvent.click(screen.getByRole('combobox', { name: 'Display total estimated balance in' }))
    await userEvent.click(await screen.findByRole('option', { name: 'EUR' }))

    // Assert
    expect((await accountCard('Vendors')).getByText(vendorsInEuros)).toBeTruthy()
    expect(screen.getByText(`${formatAmount(allInEuros, 'EUR')} EUR`)).toBeTruthy()
  })

  it('lists the five latest payments, with who, when, status and amount', async () => {
    // Act
    renderDashboard()

    // Assert
    const rows = await rowsOf('Recent payments')
    expect(rows).toHaveLength(5)
    expect(rows[0]).toBe('Marlow & Finch LLPLast updated 14/12/26 at 09:41Failed1,200.00GBP')
  })

  it('lists the five latest trades, with the pair, rate, status and what was bought', async () => {
    // Act
    renderDashboard()

    // Assert
    const rows = await rowsOf('Recent trades')
    expect(rows).toHaveLength(5)
    expect(rows[0]).toBe('Sell GBP • Buy USDRate 1.2716Settled63,580.00USD')
    expect(rows[2]).toBe('Sell USD • Buy JPYRate 152.38Settled1,523,800JPY')
  })

  it('offers a new trade, and a new payment of each kind', async () => {
    // Arrange
    renderDashboard()

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'New payment' }))

    // Assert
    expect(screen.getByRole('link', { name: 'New trade' }).getAttribute('href')).toBe('/e/acme/trades/new')
    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByRole('menuitem', { name: /Single payment/ })).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: /Bulk payment/ })).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: /Internal transfer/ }).getAttribute('aria-disabled')).toBe('true')
  })
})

describe('Entity dashboard with nothing yet', () => {
  it('has no approvals banner, and says the recent cards are empty', async () => {
    // Act
    renderDashboard('theta')

    // Assert
    expect(await screen.findByText('No payments yet')).toBeTruthy()
    expect(screen.getByText('Payments you send from Theta Group will appear here.')).toBeTruthy()
    expect(await screen.findByText('No trades yet')).toBeTruthy()
    expect(screen.queryByText(/waiting for your approval/)).toBeNull()
  })
})

describe('Entity dashboard while loading, or failing', () => {
  it('marks a panel busy until its data arrives', async () => {
    // Arrange: the trades never arrive.
    server.use(http.get(api(endpoints.entityTrades.path), () => delay('infinite')))

    // Act
    renderDashboard()

    // Assert
    const panel = await screen.findByRole('region', { name: 'Recent trades' })
    expect(panel.getAttribute('aria-busy')).toBe('true')
  })

  it('keeps a failing panel to itself, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entityPayments.path), () => unavailable('Down')))

    // Act
    renderDashboard()

    // Assert
    const payments = within(await screen.findByRole('region', { name: 'Recent payments' }))
    expect((await payments.findByRole('alert')).textContent).toMatch(/^We couldn’t load recent payments\.Retry$/)
    expect(await rowsOf('Recent trades')).toHaveLength(5)
  })
})

describe('Entity dashboard while the entity itself loads, on a refresh', () => {
  it('draws the header’s actions, the accounts row and both recent cards, each panel in its skeleton', async () => {
    // Arrange: nothing in the cache, as on a cold refresh.

    // Act
    const { container } = renderApp(<DashboardLoading entityId="acme" />)

    // Assert
    const page = await screen.findByRole('region', { name: 'Loading the dashboard' })
    expect(page.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('link', { name: 'New trade' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'New payment' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Your accounts' })).toBeTruthy()
    for (const name of ['Recent payments', 'Recent trades']) {
      expect(screen.getByRole('region', { name }).getAttribute('aria-busy')).toBe('true')
    }
    await expectNoAxeViolations(container)
  })

  it('draws the entity’s name and its approvals banner as they will be, once the entity list is known', async () => {
    // Arrange: the entity list in the cache, as after the global dashboard; this entity's own data still to come.
    function AfterEntityList() {
      useSuspenseQuery(entitiesQuery())

      return <DashboardLoading entityId="acme" />
    }

    // Act
    renderApp(
      <Suspense>
        <AfterEntityList />
      </Suspense>,
    )

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Acme Corp' })).toBeTruthy()
    expect(screen.getByText('3 payments and 1 bulk batch are waiting for your approval')).toBeTruthy()
  })

  it('draws an application’s address as unknown, since only the loader can say it has no dashboard', async () => {
    // Arrange: the entity list in the cache, Mu Trading still an application.
    function AfterEntityList() {
      useSuspenseQuery(entitiesQuery())

      return <DashboardLoading entityId="mu" />
    }

    // Act
    renderApp(
      <Suspense>
        <AfterEntityList />
      </Suspense>,
    )

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading the dashboard' })).toBeTruthy()
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
  })
})
