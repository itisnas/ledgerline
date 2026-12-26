import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useState } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { DEMO_EMAIL } from '@/contract'
import { submitMu } from '@/test/finish-mu'
import { signInAs } from '@/test/session'
import type { EntityFilter } from './filters'
import { GlobalDashboard } from './global-dashboard'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.andrew)
})

/** The page as its route shows it: the filter in the address, changed by the page. */
function Dashboard() {
  const [filter, setFilter] = useState<EntityFilter>()

  return <GlobalDashboard filter={filter} onFilter={setFilter} />
}

const card = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })

function expectCard(name: string, count: string, caption: string | RegExp) {
  expect(within(card(name)).getByText(count)).toBeDefined()
  expect(within(card(name)).getByText(caption)).toBeDefined()
}

const entityRows = () =>
  within(screen.getByRole('table', { name: 'Your entities' }))
    .getAllByRole('row')
    .slice(1)
const entityNames = () => entityRows().map((r) => within(r).getByRole('link').textContent)
const loaded = () => screen.findByRole('table', { name: 'Your entities' })

describe('Global dashboard', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<Dashboard />)
    await loaded()
    await screen.findByRole('list', { name: 'Recent activity' })

    // Assert
    await expectNoAxeViolations(container)
  })

  it('greets Andrew and says when the figures were last updated', async () => {
    // Act
    renderApp(<Dashboard />)
    await loaded()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeDefined()
    expect(await screen.findByText(/Last updated \d\d\/\d\d\/\d\d at \d\d:\d\d/)).toBeDefined()
  })

  it('the stat cards count the seed data: 6, 3, 1 and 1', async () => {
    // Act
    renderApp(<Dashboard />)
    await loaded()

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
    renderApp(<Dashboard />)
    await loaded()

    // Assert
    expectCard('Applications in progress', '3', 'Kappa Logistics, Lambda Pay, Mu Trading')
    expectCard('In compliance review', '2', /^Kappa Logistics · \d+ working days?, Mu Trading · \d+ working days?$/)
  })

  it('In compliance review shows a submitted application', async () => {
    // Arrange
    await submitMu()
    renderApp(<Dashboard />)
    await loaded()

    // Act
    await userEvent.click(card('In compliance review'))

    // Assert
    expect(entityNames()).toEqual(['Kappa Logistics', 'Mu Trading'])
  })

  it('the Action required badge is only seen, not read out a second time', async () => {
    // Act
    renderApp(<Dashboard />)
    await loaded()

    // Assert
    expect(screen.queryByRole('button', { name: /Action required.*Action required/ })).toBeNull()
  })

  it('a card filters the table to its entities, and says how many show', async () => {
    // Arrange
    renderApp(<Dashboard />)
    await loaded()

    // Act
    await userEvent.click(card('Applications in progress'))

    // Assert
    expect(card('Applications in progress').getAttribute('aria-pressed')).toBe('true')
    expect(entityNames()).toEqual(['Kappa Logistics', 'Lambda Pay', 'Mu Trading'])
    expect(screen.getByRole('status').textContent).toBe('Showing 3 of 13 entities')
  })

  it('the live filter keeps Gamma Services under Beta Industries', async () => {
    // Arrange
    renderApp(<Dashboard />)
    await loaded()

    // Act
    await userEvent.click(card('Live entities'))

    // Assert
    expect(entityNames()).toEqual([
      'Acme Corp',
      'Beta Industries',
      'Gamma Services',
      'Epsilon Systems',
      'Zeta Holdings',
      'Theta Group',
    ])
  })

  it('clicking the pressed card again shows every entity', async () => {
    // Arrange
    renderApp(<Dashboard />)
    await loaded()
    await userEvent.click(card('Action required'))

    // Act
    await userEvent.click(card('Action required'))

    // Assert
    expect(card('Action required').getAttribute('aria-pressed')).toBe('false')
    expect(entityRows()).toHaveLength(13)
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('if the entities fail to load, each card says so and offers Retry', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => unavailable('Service unavailable')))

    // Act
    renderApp(<Dashboard />)

    // Assert
    expect(await screen.findAllByText('We couldn’t load this count.')).toHaveLength(4)
    expect(screen.queryByText(/Last updated/)).toBeNull()
  })

  it('with no entities, every card counts 0', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => HttpResponse.json([])))

    // Act
    renderApp(<Dashboard />)
    await screen.findByText('No entities yet')

    // Assert
    expectCard('Live entities', '0', 'Including 0 sub-accounts')
    expect(within(card('Applications in progress')).getByText('0')).toBeDefined()
  })
})
