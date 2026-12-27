import { screen, within } from '@testing-library/react'
import { useSuspenseQuery } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { Suspense } from 'react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { write } from '@/server/store/db'
import { SEED_ACCOUNTS } from '@/server/seeds/banking'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { rejectRequest } from '@/test/reject-request'
import { renderApp } from '@/test/render-app'
import { entitiesQuery, summaryQuery } from '@/web/api/entities'
import { signInAs } from '@/test/session'
import { formatAmount } from '@/web/lib/money'
import { EntityAccess } from '@/web/components/access'
import { RoleControl } from '@/web/features/demo/demo-settings'
import { DashboardLoading, EntityDashboard } from './entity-dashboard'
import { ACME, BETA, DELTA, EPSILON, GAMMA, MU, NU, THETA } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

// As the entity layout draws it: inside the entity's access.
const renderDashboard = (entityId = ACME) =>
  renderApp(
    <EntityAccess entityId={entityId}>
      <EntityDashboard entityId={entityId} />
    </EntityAccess>,
  )

const accountCard = async (name: string) => within(await screen.findByRole('article', { name }))

const rowsOf = async (list: string) =>
  within(await screen.findByRole('list', { name: list }))
    .getAllByRole('listitem')
    .map((row) => row.textContent)

describe('Entity dashboard (canvas EntityDash)', () => {
  it('keeps an onboarding outage in a preview’s application card, with a way to try again', async () => {
    // Arrange
    server.use(http.get(api(endpoints.application.path), () => unavailable('Service unavailable')))

    // Act
    renderDashboard(MU)

    // Assert
    expect((await screen.findByRole('alert')).textContent).toContain('We couldn’t load your application.')
    expect(screen.getByRole('button', { name: /try again|retry/i })).toBeTruthy()
    expect(screen.getByRole('article', { name: 'Main account' })).toBeTruthy()
  })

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
    expect(screen.getByRole('link', { name: 'Review' }).getAttribute('href')).toBe(`/entities/${ACME}/approvals`)
  })

  it('shows each account’s balance estimate, its currencies and its details', async () => {
    // Act
    renderDashboard()

    // Assert
    const vendors = await accountCard('Vendors')
    expect(vendors.getByText('5 currencies')).toBeTruthy()
    expect(vendors.getByText('1,245,987.50')).toBeTruthy()
    expect(vendors.getByRole('button', { name: /^GB\d\d LDGR…7890 12, copy Vendors IBAN$/ })).toBeTruthy()
    expect(vendors.getByRole('button', { name: '56789012, copy Vendors account number' })).toBeTruthy()
    expect(vendors.getByRole('button', { name: 'LDGRGB2L, copy Vendors SWIFT/BIC' })).toBeTruthy()
    expect(vendors.getByRole('button', { name: '40-12-34, copy Vendors sort code' })).toBeTruthy()
    expect(screen.getByText('4,103,571.70 GBP')).toBeTruthy()
  })

  it('shows the estimates in another currency when asked', async () => {
    // Arrange
    const acmes = SEED_ACCOUNTS.filter((account) => account.entityId === ACME)
    const vendorsInEuros = formatAmount(balanceEstimate(acmes[0].balances, 'EUR'), 'EUR')
    const allInEuros = balanceEstimate(
      acmes.flatMap((account) => account.balances),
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
    expect(screen.getByRole('link', { name: 'New trade' }).getAttribute('href')).toBe(`/entities/${ACME}/trades/new`)
    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByRole('menuitem', { name: /Single payment/ })).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: /Bulk payment/ })).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: /Internal transfer/ })).toBeTruthy()
  })
})

describe('Entity dashboard with nothing yet', () => {
  it('has no approvals banner, and says the recent cards are empty', async () => {
    // Act
    renderDashboard(THETA)

    // Assert
    expect(await screen.findByText('No payments yet')).toBeTruthy()
    expect(screen.getByText('Payments you send from Theta Group will appear here.')).toBeTruthy()
    expect(await screen.findByText('No trades yet')).toBeTruthy()
    expect(screen.queryByText(/waiting for your approval/)).toBeNull()
  })
})

describe('Entity dashboard for a Viewer (canvas EntityDash, Epsilon)', () => {
  it('keeps New trade and New payment in view, disabled, each saying why', async () => {
    // Act
    renderDashboard(EPSILON)

    // Assert
    const trade = await screen.findByRole('button', {
      name: 'New trade',
      description: 'Your role (Viewer) can’t book trades.',
    })
    const payment = screen.getByRole('button', {
      name: 'New payment',
      description: 'Your role (Viewer) can’t make payments.',
    })
    expect([trade.getAttribute('aria-disabled'), payment.getAttribute('aria-disabled')]).toEqual(['true', 'true'])
    expect(screen.getByText('Fintech · You’re a Viewer')).toBeTruthy()
  })

  it('follows the role Demo controls picks: as a Viewer, Acme has nothing to approve or pay', async () => {
    // Arrange
    renderApp(
      <>
        <RoleControl entity={{ id: ACME, name: 'Acme Corp', role: 'Administrator' }} />
        <EntityAccess entityId={ACME}>
          <EntityDashboard entityId={ACME} />
        </EntityAccess>
      </>,
    )
    await screen.findByText(/waiting for your approval/)

    // Act
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Role in Acme Corp' })).getByRole('button', { name: 'Viewer' }),
    )

    // Assert
    expect(await screen.findByText('Private limited company · You’re a Viewer')).toBeTruthy()
    expect(screen.queryByText(/waiting for your approval/)).toBeNull()
    expect(screen.getByRole('button', { name: 'New payment' }).getAttribute('aria-disabled')).toBe('true')
  })
})

describe('Entity dashboard for an inactive entity (canvas EntityDash, Delta)', () => {
  it('says it is no longer active, and since when, with every action hidden', async () => {
    // Act
    const { container } = renderDashboard(DELTA)

    // Assert
    expect(await screen.findByText('This entity is no longer active. You can view its history.')).toBeTruthy()
    expect(screen.getByText('Deactivated by Ledgerline on 30/10/26')).toBeTruthy()
    expect(screen.getByText('Inactive')).toBeTruthy()
    expect(screen.getByText('Private limited company · You were an Approver')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'New payment' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'New trade' })).toBeNull()
    await rowsOf('Recent trades')
    await expectNoAxeViolations(container)
  })

  it('still shows its history', async () => {
    // Act
    renderDashboard(DELTA)

    // Assert
    const rows = await rowsOf('Recent payments')
    expect(rows[1]).toBe('Final balance transferLast updated 27/10/26 at 12:00Completed81,955.40GBP')
  })
})

describe('Entity dashboard for a parent entity (canvas EntityDash, Beta)', () => {
  it('lists its sub-accounts, each opening its own dashboard', async () => {
    // Act
    renderDashboard(BETA)

    // Assert
    const card = within(await screen.findByRole('region', { name: 'Sub-accounts' }))
    expect(card.getByText('Child entities Beta Industries holds money for')).toBeTruthy()
    const gamma = await card.findByRole('link', { name: /Gamma Services/ })
    expect(gamma.getAttribute('href')).toBe(`/entities/${GAMMA}`)
    expect(gamma.textContent).toMatch(
      /^Gamma ServicesSub-account · Client funds · 2 accounts · GB\d\d LDGR…7930 02ActiveBalance estimate612,480.35 GBP$/,
    )
    expect(screen.getByText('Private limited company · You’re an Administrator · (1 child account)')).toBeTruthy()
  })

  it('lists a sub-account still with compliance as Pending, under the live ones and opening nothing', async () => {
    // Act
    renderDashboard(BETA)

    // Assert
    const list = await screen.findByRole('list', { name: 'Sub-accounts' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[1].textContent).toMatch(/^Beta PayrollSub-account · PayrollPendingRequested\d\d\/\d\d\/\d\d$/)
    expect(within(rows[1]).queryByRole('link')).toBeNull()
  })

  it('keeps a rejected sub-account in the list, with compliance’s reason', async () => {
    // Arrange
    rejectRequest('sub-beta-payroll', 'Payroll needs its own signatory list.')

    // Act
    const { container } = renderDashboard(BETA)

    // Assert
    const list = await screen.findByRole('list', { name: 'Sub-accounts' })
    expect(within(list).getAllByRole('listitem')[1].textContent).toMatch(
      /^Beta PayrollSub-account · Payroll · Compliance’s reason: Payroll needs its own signatory list\.RejectedRequested\d\d\/\d\d\/\d\d$/,
    )
    await expectNoAxeViolations(container)
  })

  it('asks for a sub-account under the entity it is on, which then waits as Pending', async () => {
    // Arrange: the count the card's skeleton is drawn from, in words, as a skeleton says nothing.
    function RequestCount() {
      const { data: summary } = useSuspenseQuery(summaryQuery(BETA))

      return <p>{summary.subAccountRequests} requested</p>
    }
    renderApp(
      <EntityAccess entityId={BETA}>
        <EntityDashboard entityId={BETA} />
        <RequestCount />
      </EntityAccess>,
    )
    await screen.findByRole('list', { name: 'Sub-accounts' })
    await userEvent.click(screen.getByRole('button', { name: 'New sub-account' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Request a sub-account' }))
    const parent = dialog.getByRole('combobox', { name: 'Parent entity' }).textContent
    await userEvent.type(dialog.getByRole('textbox', { name: 'Sub-account name' }), 'Beta Treasury')
    await userEvent.click(dialog.getByRole('combobox', { name: 'Purpose' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Treasury' }))

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Send request' }))

    // Assert
    expect(parent).toMatch(/^Beta Industries/)
    expect(await screen.findByText('Beta Treasury')).toBeTruthy()
    expect(await rowsOf('Sub-accounts')).toHaveLength(3)
    expect(await screen.findByText('2 requested')).toBeTruthy()
  })

  it('says why a role that can’t ask for a sub-account can’t', async () => {
    // Arrange
    write((db) => {
      db.demo.roles[BETA] = 'Viewer'
    })

    // Act
    renderDashboard(BETA)

    // Assert
    const button = await screen.findByRole('button', {
      name: 'New sub-account',
      description: 'Your role (Viewer) can’t request sub-accounts.',
    })
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('says so when the requests can’t load, and lists them after Retry', async () => {
    // Arrange
    server.use(
      http.get(api(endpoints.subAccountRequests.path), () => unavailable('Service unavailable'), { once: true }),
    )
    renderDashboard(BETA)
    const card = within(await screen.findByRole('region', { name: 'Sub-accounts' }))
    const error = await card.findByRole('alert')

    // Act
    await userEvent.click(card.getByRole('button', { name: 'Retry' }))

    // Assert
    expect(error.textContent).toContain('sub-accounts')
    expect(await card.findByText('Beta Payroll')).toBeTruthy()
  })

  it('a sub-account names its parent, and links to it', async () => {
    // Act
    renderDashboard(GAMMA)

    // Assert
    const parent = await screen.findByRole('link', { name: 'Beta Industries' })
    expect(parent.getAttribute('href')).toBe(`/entities/${BETA}`)
    expect(screen.getByText(/^Sub-account of .*· You’re an? \w+$/)).toBeTruthy()
  })

  it('offers no new sub-account once the parent is inactive', async () => {
    // Arrange
    write((db) => {
      const beta = db.entities.find((entity) => entity.id === BETA)
      if (beta) beta.status = 'Inactive'
    })

    // Act
    renderDashboard(BETA)

    // Assert
    await screen.findByRole('link', { name: /Gamma Services/ })
    expect(screen.queryByRole('button', { name: 'New sub-account' })).toBeNull()
  })

  it('has no Sub-accounts card for an entity without any', async () => {
    // Arrange
    renderDashboard()

    // Act
    await accountCard('Vendors')

    // Assert
    expect(screen.queryByRole('region', { name: 'Sub-accounts' })).toBeNull()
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

  it('names each account’s card while it loads, so a screen reader can tell which is still coming', async () => {
    // Arrange: the accounts never arrive.
    server.use(http.get(api(endpoints.entityAccounts.path), () => delay('infinite')))

    // Act
    renderDashboard()

    // Assert
    for (const name of ['Account 1 of 3', 'Account 2 of 3', 'Account 3 of 3']) {
      expect((await screen.findByRole('region', { name })).getAttribute('aria-busy')).toBe('true')
    }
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
  it('draws the accounts row and both recent cards in their skeletons, and no actions until the role is known', async () => {
    // Arrange: nothing in the cache, as on a cold refresh.

    // Act
    const { container } = renderApp(<DashboardLoading entityId={ACME} />)

    // Assert
    const page = await screen.findByRole('region', { name: 'Loading the dashboard' })
    expect(page.getAttribute('aria-busy')).toBe('true')
    expect(screen.queryByRole('button', { name: 'New payment' })).toBeNull()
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

      return (
        <EntityAccess entityId={ACME}>
          <DashboardLoading entityId={ACME} />
        </EntityAccess>
      )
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

  it('opens no sub-account dialog yet, as the page replacing this view would close it', async () => {
    // Arrange: the entity list in the cache; the summary still to come.
    function AfterEntityList() {
      useSuspenseQuery(entitiesQuery())

      return (
        <EntityAccess entityId={BETA}>
          <DashboardLoading entityId={BETA} />
        </EntityAccess>
      )
    }

    // Act
    renderApp(
      <Suspense>
        <AfterEntityList />
      </Suspense>,
    )

    // Assert
    expect(await screen.findByRole('button', { name: 'New sub-account' })).toHaveProperty('disabled', true)
  })

  it('draws a preview as it will be, with no sample data yet, once the entity list is known', async () => {
    // Arrange: the entity list in the cache; the preview itself still to come.
    function AfterEntityList() {
      useSuspenseQuery(entitiesQuery())

      return (
        <EntityAccess entityId={MU}>
          <DashboardLoading entityId={MU} />
        </EntityAccess>
      )
    }

    // Act
    renderApp(
      <Suspense>
        <AfterEntityList />
      </Suspense>,
    )

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Loading the dashboard' })).toBeTruthy()
    expect(screen.queryByRole('article')).toBeNull()
  })

  it('draws a rejected application’s address as unknown, since only the loader can say it has no dashboard', async () => {
    // Arrange: the entity list in the cache, Nu Ventures rejected.
    function AfterEntityList() {
      useSuspenseQuery(entitiesQuery())

      return <DashboardLoading entityId={NU} />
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
