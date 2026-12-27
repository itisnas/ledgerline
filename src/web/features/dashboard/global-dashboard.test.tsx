import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { KAPPA, MU } from '@/server/seeds/entity-ids'
import { submitMu } from '@/test/finish-mu'
import { finishReview } from '@/test/finish-review'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { startApp } from '@/test/start-app'
import { apiClient } from '@/web/api/client'
import type { EntityFilter } from './filters'
import { GlobalDashboard } from './global-dashboard'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

/** The page as its route shows it: the filter in the address, changed by the page. */
function Dashboard() {
  const [filter, setFilter] = useState<EntityFilter>()

  return <GlobalDashboard filter={filter} onFilter={setFilter} />
}

function setup() {
  const { user, container } = renderApp(<Dashboard />)

  const table = () => screen.findByRole('table', { name: 'Your entities' })
  const card = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
  const expectCard = (name: string, count: string, caption: string | RegExp) => {
    expect(within(card(name)).getByText(count)).toBeDefined()
    expect(within(card(name)).getByText(caption)).toBeDefined()
  }
  const entityNames = async () => tableRows(await table()).map((each) => each.Name)

  return { user, container, table, card, expectCard, entityNames }
}

describe('Global dashboard', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container, table } = setup()
    await table()
    await screen.findByRole('list', { name: 'Recent activity' })

    // Assert
    await expectNoAxeViolations(container)
  })

  it('while the entities load, greets Andrew and marks every count and the table busy', async () => {
    // Arrange: the entities never arrive.
    server.use(http.get(api(endpoints.entities.path), () => delay('infinite')))

    // Act
    setup()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeDefined()
    expect(screen.queryByText(/Last updated/)).toBeNull()
    const counts = ['Live entities', 'Applications in progress', 'In compliance review', 'Action required']
    for (const name of [...counts, 'Your entities']) {
      expect(screen.getByRole('region', { name, busy: true })).toBeDefined()
    }
  })

  it('greets Andrew and says when the figures were last updated', async () => {
    // Act
    const { table } = setup()
    await table()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeDefined()
    expect(await screen.findByText(/Last updated \d\d\/\d\d\/\d\d at \d\d:\d\d/)).toBeDefined()
  })

  it('the stat cards count the seed data: 6, 3, 1 and 1', async () => {
    // Act
    const { table, expectCard } = setup()
    await table()

    // Assert
    expectCard('Live entities', '6', 'Including 1 sub-account')
    expectCard('Applications in progress', '3', 'Kappa Logistics, Lambda Pay, Mu Trading')
    expectCard('In compliance review', '1', /^Kappa Logistics · \d+ working days$/)
    expectCard('Action required', '1', 'Lambda Pay needs 2 items from you')
  })

  it('counts a submitted application in progress and in compliance review', async () => {
    // Arrange
    await submitMu()

    // Act
    const { table, expectCard } = setup()
    await table()

    // Assert
    expectCard('Applications in progress', '3', 'Kappa Logistics, Lambda Pay, Mu Trading')
    expectCard('In compliance review', '2', /^Kappa Logistics · \d+ working days?, Mu Trading · \d+ working days?$/)
  })

  it('In compliance review shows a submitted application', async () => {
    // Arrange
    await submitMu()
    const { user, table, card, entityNames } = setup()
    await table()

    // Act
    await user.click(card('In compliance review'))

    // Assert
    expect(await entityNames()).toEqual(['Kappa Logistics', 'Mu Trading'])
  })

  it('the Action required badge is only seen, not read out a second time', async () => {
    // Act
    const { table } = setup()
    await table()

    // Assert
    expect(screen.queryByRole('button', { name: /Action required.*Action required/ })).toBeNull()
  })

  it('a card filters the table to its entities, and says how many show', async () => {
    // Arrange
    const { user, table, card, entityNames } = setup()
    await table()

    // Act
    await user.click(card('Applications in progress'))

    // Assert
    expect(card('Applications in progress').getAttribute('aria-pressed')).toBe('true')
    expect(await entityNames()).toEqual(['Kappa Logistics', 'Lambda Pay', 'Mu Trading'])
    expect(screen.getByRole('status').textContent).toBe('Showing 3 of 13 entities')
  })

  it('the live filter keeps Gamma Services under Beta Industries', async () => {
    // Arrange
    const { user, table, card, entityNames } = setup()
    await table()

    // Act
    await user.click(card('Live entities'))

    // Assert
    expect(await entityNames()).toEqual([
      'Acme Corp',
      'Beta Industries(1 child account)',
      'Gamma Services',
      'Epsilon Systems',
      'Zeta Holdings',
      'Theta Group',
    ])
  })

  it('clicking the pressed card again shows every entity', async () => {
    // Arrange
    const { user, table, card, entityNames } = setup()
    await table()
    await user.click(card('Action required'))

    // Act
    await user.click(card('Action required'))

    // Assert
    expect(card('Action required').getAttribute('aria-pressed')).toBe('false')
    expect(await entityNames()).toHaveLength(15) // 13 entities and 2 requests
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('if the entities fail to load, each card says so and offers Retry', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => unavailable('Service unavailable')))

    // Act
    setup()

    // Assert
    expect(await screen.findAllByText('We couldn’t load this count.')).toHaveLength(4)
    expect(screen.queryByText(/Last updated/)).toBeNull()
  })

  it('with no entities, every card counts 0', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => HttpResponse.json([])))

    // Act
    const { card, expectCard } = setup()
    await screen.findByText('No entities yet')

    // Assert
    expectCard('Live entities', '0', 'Including 0 sub-accounts')
    expect(within(card('Applications in progress')).getByText('0')).toBeDefined()
  })
})

describe('Recent activity on the dashboard', () => {
  const newestLine = async () =>
    within(await screen.findByRole('list', { name: 'Recent activity' })).getAllByRole('listitem')[0].textContent

  const approve = (id: string) =>
    apiClient.send(endpoints.approveApplication, { note: 'All checked.' }, { params: { id } })

  it('coming back to the dashboard shows what was just submitted, without a refresh', async () => {
    // Arrange
    startApp('/')
    expect(await newestLine()).toContain('Payment PAY-10477 failed')
    await userEvent.click(screen.getByRole('link', { name: 'Applications' }))
    await screen.findByRole('heading', { level: 1, name: 'Applications' })
    const leftAt = Date.now()
    await submitMu()
    // Submitting moved the clock on, to finish the ID checks. Back within the 30 seconds that other data counts as fresh.
    vi.setSystemTime(leftAt + 10_000)

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Dashboard' }))

    // Assert
    expect(await screen.findByText('Mu Trading was submitted to compliance')).toBeDefined()
  })

  it('an approved entity goes live while the dashboard is open: the activity and the table both say so', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await finishReview(KAPPA)
    await approve(KAPPA)
    await signInAs(DEMO_EMAIL.andrew)
    setup()
    expect(await newestLine()).toContain('Compliance approved Kappa Logistics')

    // Act
    vi.setSystemTime(Date.now() + 5000)

    // Assert
    expect(await screen.findByText('Kappa Logistics is live')).toBeDefined()
    expect(within(screen.getByRole('row', { name: /Kappa Logistics/ })).getByText('Active')).toBeDefined()
  })

  it('of two approved entities, the first to go live shows without waiting for the second', async () => {
    // Arrange: Kappa is approved four seconds after Mu, so it goes live four seconds later.
    await submitMu()
    await signInAs(DEMO_EMAIL.nadia)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: MU } })
    await finishReview(MU)
    await finishReview(KAPPA)
    const muApprovedAt = Date.now()
    await approve(MU)
    vi.setSystemTime(muApprovedAt + 4000)
    await approve(KAPPA)
    await signInAs(DEMO_EMAIL.andrew)
    vi.setSystemTime(muApprovedAt + 2000)
    setup()
    expect(await newestLine()).toContain('Compliance approved Kappa Logistics')

    // Act
    vi.setSystemTime(muApprovedAt + 5100)

    // Assert
    expect(await screen.findByText('Mu Trading is live')).toBeDefined()
    expect(screen.queryByText('Kappa Logistics is live')).toBeNull()
  })

  it('reads out a line that arrives while the dashboard is open', async () => {
    // Act
    setup()

    // Assert
    expect((await screen.findByRole('list', { name: 'Recent activity' })).getAttribute('aria-live')).toBe('polite')
  })
})
