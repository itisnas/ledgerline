import { screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { apiClient } from '@/web/api/client'
import { QueuePage } from './queue-page'
import type { QueueSearch } from './queue-search'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Queue({ initial }: { initial: QueueSearch }) {
  const [search, setSearch] = useState(initial)

  return <QueuePage search={search} onSearch={setSearch} />
}

function setup(initial: QueueSearch = {}) {
  const { user, container } = renderApp(<Queue initial={initial} />)

  const table = () => screen.findByRole('table')
  const row = async (name: string) => within(await screen.findByRole('row', { name: new RegExp(name) }))
  const rows = async () => tableRows(await table())
  /** Each row's entity name, without the tag some carry under it. */
  const names = async () => (await rows()).map((each) => each['Entity name'].replace('Changed since review', ''))
  const rowText = async (name: string) => (await rows()).find((each) => each['Entity name'].startsWith(name))
  const filters = () => within(screen.getByRole('group', { name: 'Filters' }))
  const openActions = async (name: string) => {
    await user.click((await row(name)).getByRole('button', { name: `More actions for ${name}` }))

    return within(await screen.findByRole('menu', { name: `Actions for ${name}` }))
  }

  return { user, container, table, row, names, rowText, filters, openActions }
}

describe('Compliance queue', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container, table } = setup()
    await table()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('while loading, shows the tabs without counts and a busy panel named after its tab, and neither a table nor “no matches”', async () => {
    // Arrange: the queue never arrives.
    server.use(http.get(api(endpoints.complianceQueue.path), () => delay('infinite')))

    // Act
    setup()

    // Assert
    const tabs = await screen.findAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Unassigned',
      'My reviews',
      'All in review',
      'Waiting on client',
      'Decided',
    ])
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByText('No applications match.')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('region', { name: 'All in review' }).getAttribute('aria-busy')).toBe('true')
  })

  it('counts each tab, and opens on all in review, oldest first', async () => {
    // Act
    const { names } = setup()

    // Assert: the rows first, as the tabs are there, without counts, while the queue loads.
    expect(await names()).toEqual(['Kappa Logistics', 'Rho Analytics'])
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Unassigned2',
      'My reviews1',
      'All in review2',
      'Waiting on client1',
      'Decided15',
    ])
    expect(screen.getByRole('tab', { name: /All in review/ }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('columnheader', { name: /Time in queue/ }).getAttribute('aria-sort')).toBe('descending')
  })

  it('shows each case’s details, with time in queue against the SLA and the changed tag', async () => {
    // Act
    const { rowText } = setup()

    // Assert
    expect(await rowText('Kappa Logistics')).toMatchObject({
      'Application ID': 'APP-2026-0431',
      'Entity name': 'Kappa Logistics',
      Type: 'Private limited company',
      Country: 'UK',
      Risk: 'Medium',
      Submitted: '08/12/26',
      'Time in queue': '5 days · over SLA',
      Assignee: expect.stringContaining('Nadia Karim'),
      Status: 'In review',
    })
    expect(await rowText('Rho Analytics')).toMatchObject({
      'Entity name': 'Rho AnalyticsChanged since review',
      'Time in queue': '3 days',
    })
  })

  it('lists the unclaimed cases on the Unassigned tab', async () => {
    // Arrange
    const { user, row, names, rowText } = setup()

    // Act
    await user.click(await screen.findByRole('tab', { name: /Unassigned/ }))

    // Assert
    expect(await names()).toEqual(['Sigma Remit', 'Omicron Freight'])
    expect(await rowText('Sigma Remit')).toMatchObject({ Assignee: 'Unassigned' })
    expect((await row('Sigma Remit')).getByRole('button', { name: 'Claim' })).toBeTruthy()
  })

  it('sorts by risk highest first on the first press', async () => {
    // Arrange
    const { user, table, names } = setup({ tab: 'decided' })
    const queue = within(await table())

    // Act
    await user.click(queue.getByRole('button', { name: 'Risk' }))

    // Assert
    expect(screen.getByRole('columnheader', { name: 'Risk' }).getAttribute('aria-sort')).toBe('descending')
    expect((await names()).slice(0, 3).sort()).toEqual(['Nu Ventures', 'Redwood Freight', 'Tidewell Seafoods'])
  })

  it('filters by risk, and says how many are left', async () => {
    // Arrange
    const { user, table, names, filters } = setup({ tab: 'decided' })
    await table()

    // Act
    await user.click(filters().getByRole('button', { name: 'Risk' }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'High' }))
    await user.keyboard('{Escape}')

    // Assert
    expect((await names()).sort()).toEqual(['Nu Ventures', 'Redwood Freight', 'Tidewell Seafoods'])
    expect(screen.getByRole('status').textContent).toBe('3 applications')
  })

  it('lists the countries to filter by in the order of their names', async () => {
    // Arrange: the demo's cases are all from the UK. By code, the Emirates (AE) would come first.
    const queue = await apiClient.get(endpoints.complianceQueue)
    const countries = ['GB', 'AE', 'CN']
    server.use(
      http.get(api(endpoints.complianceQueue.path), () =>
        HttpResponse.json(queue.map((item, index) => ({ ...item, country: countries[index % countries.length] }))),
      ),
    )
    const { user, table, filters } = setup()
    await table()

    // Act
    await user.click(filters().getByRole('button', { name: 'Country' }))

    // Assert
    const options = await screen.findAllByRole('menuitemcheckbox')
    expect(options.map((option) => option.textContent)).toEqual(['China', 'United Arab Emirates', 'United Kingdom'])
  })

  it('filters by who holds the case', async () => {
    // Arrange
    const { user, table, names, filters } = setup()
    await table()

    // Act
    await user.click(filters().getByRole('button', { name: 'Assignee' }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Owen Price' }))
    await user.keyboard('{Escape}')

    // Assert
    expect(await names()).toEqual(['Rho Analytics'])
  })

  it('ignores a name in an old link, rather than hide every case', async () => {
    // Act
    const { names } = setup({ assignee: ['Owen Price'] })

    // Assert
    expect(await names()).toEqual(['Kappa Logistics', 'Rho Analytics'])
  })

  it('finds a case by name or ID', async () => {
    // Arrange
    const { user, table, names } = setup()
    await table()

    // Act
    await user.type(screen.getByRole('searchbox', { name: 'Search by name or application ID' }), '0438')

    // Assert
    expect(await names()).toEqual(['Rho Analytics'])
  })

  it('opens a search from the overview on the tab that holds the case', async () => {
    // Act
    const { names } = setup({ q: 'sigma' })

    // Assert: the row first, as the tab is chosen only once the queue is in.
    expect(await names()).toEqual(['Sigma Remit'])
    expect(screen.getByRole('tab', { name: /Unassigned/ }).getAttribute('aria-selected')).toBe('true')
  })

  it('says so when nothing matches', async () => {
    // Arrange
    const { user, table } = setup()
    await table()

    // Act
    await user.type(screen.getByRole('searchbox', { name: 'Search by name or application ID' }), 'zzz')

    // Assert
    expect(await screen.findByText('No applications match.')).toBeTruthy()
  })

  it('offers a retry when the queue can’t load', async () => {
    // Arrange
    server.use(http.get(api('/compliance/queue'), () => unavailable('Service unavailable')))

    // Act
    setup()

    // Assert
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeTruthy()
  })

  it('claims a case: it leaves Unassigned and is yours, in review', async () => {
    // Arrange
    const { user, row, names } = setup({ tab: 'unassigned' })
    const omicron = await row('Omicron Freight')

    // Act
    await user.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    await waitFor(async () => expect(await names()).toEqual(['Sigma Remit']))
    expect(screen.getByRole('tab', { name: /My reviews/ }).textContent).toBe('My reviews2')
  })

  it('offers a lead every reviewer to assign to, with what each holds', async () => {
    // Arrange
    const { openActions } = setup({ tab: 'unassigned' })

    // Act
    const menu = await openActions('Sigma Remit')

    // Assert
    expect(menu.getByRole('group', { name: 'Assign to… · leads only' })).toBeTruthy()
    await menu.findByRole('menuitem', { name: /Owen Price/ })
    expect(menu.getByRole('menuitem', { name: 'Nadia Karim (you) Lead · 2 open' })).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: 'Owen Price Analyst · 1 open' })).toBeTruthy()
  })

  it('assigns a case to the reviewer a lead picks', async () => {
    // Arrange
    const { user, names, rowText, openActions } = setup({ tab: 'unassigned' })
    const menu = await openActions('Sigma Remit')

    // Act
    await user.click(await menu.findByRole('menuitem', { name: /Owen Price/ }))

    // Assert
    await waitFor(async () => expect(await names()).toEqual(['Omicron Freight']))
    await user.click(screen.getByRole('tab', { name: /All in review/ }))
    expect(await rowText('Sigma Remit')).toMatchObject({ Assignee: expect.stringContaining('Owen Price') })
  })

  it('offers an analyst no one to assign to', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    const { openActions } = setup({ tab: 'unassigned' })

    // Act
    const menu = await openActions('Sigma Remit')

    // Assert
    expect(menu.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Open without claiming'])
  })

  it('says so when a claim fails, and leaves the case unassigned', async () => {
    // Arrange
    server.use(http.post(api('/compliance/applications/:id/claim'), () => unavailable('Service unavailable')))
    const { user, row, names } = setup({ tab: 'unassigned' })
    const omicron = await row('Omicron Freight')

    // Act
    await user.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    expect(await screen.findByText('We couldn’t claim Omicron Freight. Try again.')).toBeTruthy()
    expect(await names()).toEqual(['Sigma Remit', 'Omicron Freight'])
  })

  it('drops a case someone else claimed first from Unassigned when the claim is refused', async () => {
    // Arrange
    const { user, row, names } = setup({ tab: 'unassigned' })
    const omicron = await row('Omicron Freight')
    await signInAs(DEMO_EMAIL.owen)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'omicron' } })
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await user.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    await waitFor(async () => expect(await names()).toEqual(['Sigma Remit']))
  })

  it('shows an empty queue as empty', async () => {
    // Arrange
    server.use(http.get(api('/compliance/queue'), () => HttpResponse.json([])))

    // Act
    setup()

    // Assert
    expect(await screen.findByText('No applications match.')).toBeTruthy()
  })

  it('opens an unclaimed case without claiming it', async () => {
    // Arrange
    const { user, openActions } = setup({ tab: 'unassigned' })
    const menu = await openActions('Sigma Remit')

    // Act
    await user.click(await menu.findByRole('menuitem', { name: 'Open without claiming' }))

    // Assert
    expect(await screen.findByText('Page at /compliance/applications/sigma')).toBeTruthy()
  })
})
