import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
import { apiClient } from '@/web/api/client'
import { Toaster } from '@/web/components/toaster'
import { QueuePage } from './queue-page'
import type { QueueSearch } from './queue-search'
import { KAPPA } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

/** The page as its route shows it: the search in the address, changed by the page. */
function Queue({ initial }: { initial: QueueSearch }) {
  const [search, setSearch] = useState(initial)

  return <QueuePage search={search} onSearch={setSearch} />
}

const renderQueue = (initial: QueueSearch = {}) => renderApp(<Queue initial={initial} />)
const table = () => screen.findByRole('table')
/** Each row's entity name, without the tag some carry under it. */
const names = async () =>
  within(await table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[1].textContent?.replace('Changed since review', ''))
const filters = () => within(screen.getByRole('group', { name: 'Filters' }))
const cells = (name: string) =>
  within(screen.getByRole('row', { name: new RegExp(name) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

describe('Compliance queue', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderQueue()
    await table()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('while loading, shows the tabs without counts and a busy panel named after its tab, and neither a table nor “no matches”', async () => {
    // Arrange: the queue never arrives.
    server.use(http.get(api(endpoints.complianceQueue.path), () => delay('infinite')))

    // Act
    renderQueue()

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
    renderQueue()

    // Assert
    const tabs = await screen.findAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Unassigned2',
      'My reviews1',
      'All in review2',
      'Waiting on client1',
      'Decided15',
    ])
    expect(screen.getByRole('tab', { name: /All in review/ }).getAttribute('aria-selected')).toBe('true')
    expect(await names()).toEqual(['Kappa Logistics', 'Rho Analytics'])
    expect(screen.getByRole('columnheader', { name: /Time in queue/ }).getAttribute('aria-sort')).toBe('descending')
  })

  it('shows each case’s details, with time in queue against the SLA and the changed tag', async () => {
    // Act
    renderQueue()
    await table()

    // Assert
    expect(cells('Kappa Logistics').slice(0, 7)).toEqual([
      'APP-2026-0431',
      'Kappa Logistics',
      'Private limited company',
      'UK',
      'Medium',
      '08/12/26',
      '5 days · over SLA',
    ])
    expect(cells('Kappa Logistics')[7]).toContain('Nadia Karim')
    expect(cells('Kappa Logistics')[8]).toBe('In review')
    expect(cells('Rho Analytics')[1]).toBe('Rho AnalyticsChanged since review')
    expect(cells('Rho Analytics')[6]).toBe('3 days')
  })

  it('lists the unclaimed cases on the Unassigned tab', async () => {
    // Arrange
    renderQueue()

    // Act
    await userEvent.click(await screen.findByRole('tab', { name: /Unassigned/ }))

    // Assert
    expect(await names()).toEqual(['Sigma Remit', 'Omicron Freight'])
    expect(cells('Sigma Remit')[7]).toBe('Unassigned')
    expect(within(screen.getByRole('row', { name: /Sigma Remit/ })).getByRole('button', { name: 'Claim' })).toBeTruthy()
  })

  it('sorts by a column when its header is pressed', async () => {
    // Arrange
    renderQueue({ tab: 'decided' })
    await table()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Entity name' }))

    // Assert
    expect(screen.getByRole('columnheader', { name: 'Entity name' }).getAttribute('aria-sort')).toBe('ascending')
    expect((await names()).slice(0, 3)).toEqual(['Ashby Rowe Consulting', 'Brightwater Solar', 'Copperleaf Studios'])
  })

  it('sorts by risk highest first on the first press', async () => {
    // Arrange
    renderQueue({ tab: 'decided' })
    const queue = within(await table())

    // Act
    await userEvent.click(queue.getByRole('button', { name: 'Risk' }))

    // Assert
    expect(screen.getByRole('columnheader', { name: 'Risk' }).getAttribute('aria-sort')).toBe('descending')
    expect((await names()).slice(0, 3).sort()).toEqual(['Nu Ventures', 'Redwood Freight', 'Tidewell Seafoods'])
  })

  it('filters by risk, and says how many are left', async () => {
    // Arrange
    renderQueue({ tab: 'decided' })
    await table()

    // Act
    await userEvent.click(filters().getByRole('button', { name: 'Risk' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'High' }))
    await userEvent.keyboard('{Escape}')

    // Assert
    expect((await names()).sort()).toEqual(['Nu Ventures', 'Redwood Freight', 'Tidewell Seafoods'])
    expect(screen.getByRole('status').textContent).toBe('3 applications')
  })

  it('finds a case by name or ID', async () => {
    // Arrange
    renderQueue()
    await table()

    // Act
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name or application ID' }), '0438')

    // Assert
    expect(await names()).toEqual(['Rho Analytics'])
  })

  it('opens a search from the overview on the tab that holds the case', async () => {
    // Act
    renderQueue({ q: 'sigma' })

    // Assert
    expect((await screen.findByRole('tab', { name: /Unassigned/ })).getAttribute('aria-selected')).toBe('true')
    expect(await names()).toEqual(['Sigma Remit'])
  })

  it('says so when nothing matches', async () => {
    // Arrange
    renderQueue()
    await table()

    // Act
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search by name or application ID' }), 'zzz')

    // Assert
    expect(await screen.findByText('No applications match.')).toBeTruthy()
  })

  it('offers a retry when the queue can’t load', async () => {
    // Arrange
    server.use(http.get(api('/compliance/queue'), () => unavailable('Service unavailable')))

    // Act
    renderQueue()

    // Assert
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeTruthy()
  })

  it('claims a case: it leaves Unassigned and is yours, in review', async () => {
    // Arrange
    renderQueue({ tab: 'unassigned' })
    const omicron = within(await screen.findByRole('row', { name: /Omicron Freight/ }))

    // Act
    await userEvent.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    await waitFor(async () => expect(await names()).toEqual(['Sigma Remit']))
    expect(screen.getByRole('tab', { name: /My reviews/ }).textContent).toBe('My reviews2')
  })

  it('offers a lead every reviewer to assign to, with what each holds', async () => {
    // Arrange
    renderQueue({ tab: 'unassigned' })
    const sigma = within(await screen.findByRole('row', { name: /Sigma Remit/ }))

    // Act
    await userEvent.click(sigma.getByRole('button', { name: 'More actions for Sigma Remit' }))

    // Assert
    const menu = within(await screen.findByRole('menu', { name: 'Actions for Sigma Remit' }))
    expect(menu.getByRole('group', { name: 'Assign to… · leads only' })).toBeTruthy()
    await menu.findByRole('menuitem', { name: /Owen Price/ })
    expect(menu.getByRole('menuitem', { name: 'Nadia Karim (you) Lead · 2 open' })).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: 'Owen Price Analyst · 1 open' })).toBeTruthy()
  })

  it('assigns a case to the reviewer a lead picks', async () => {
    // Arrange
    renderQueue({ tab: 'unassigned' })
    const sigma = within(await screen.findByRole('row', { name: /Sigma Remit/ }))
    await userEvent.click(sigma.getByRole('button', { name: 'More actions for Sigma Remit' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: /Owen Price/ }))

    // Assert
    await waitFor(async () => expect(await names()).toEqual(['Omicron Freight']))
    await userEvent.click(screen.getByRole('tab', { name: /All in review/ }))
    expect(cells('Sigma Remit')[7]).toBe('OOwen Price')
  })

  it('offers an analyst no one to assign to', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    renderQueue({ tab: 'unassigned' })
    const sigma = within(await screen.findByRole('row', { name: /Sigma Remit/ }))

    // Act
    await userEvent.click(sigma.getByRole('button', { name: 'More actions for Sigma Remit' }))

    // Assert
    const menu = within(await screen.findByRole('menu', { name: 'Actions for Sigma Remit' }))
    expect(menu.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Open without claiming'])
  })

  it('says so when a claim fails, and leaves the case unassigned', async () => {
    // Arrange
    server.use(http.post(api('/compliance/applications/:id/claim'), () => unavailable('Service unavailable')))
    renderApp(
      <>
        <Queue initial={{ tab: 'unassigned' }} />
        <Toaster />
      </>,
    )
    const omicron = within(await screen.findByRole('row', { name: /Omicron Freight/ }))

    // Act
    await userEvent.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    expect(await screen.findByText('We couldn’t claim Omicron Freight. Try again.')).toBeTruthy()
    expect(await names()).toEqual(['Sigma Remit', 'Omicron Freight'])
  })

  it('drops a case someone else claimed first from Unassigned when the claim is refused', async () => {
    // Arrange
    renderQueue({ tab: 'unassigned' })
    const omicron = within(await screen.findByRole('row', { name: /Omicron Freight/ }))
    await signInAs(DEMO_EMAIL.owen)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'omicron' } })
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    await userEvent.click(omicron.getByRole('button', { name: 'Claim' }))

    // Assert
    await waitFor(async () => expect(await names()).toEqual(['Sigma Remit']))
  })

  it('shows an empty queue as empty', async () => {
    // Arrange
    server.use(http.get(api('/compliance/queue'), () => HttpResponse.json([])))

    // Act
    renderQueue()

    // Assert
    expect(await screen.findByText('No applications match.')).toBeTruthy()
  })

  it('opens a held case in the review workspace', async () => {
    // Arrange
    renderQueue()
    const kappa = within(await screen.findByRole('row', { name: /Kappa Logistics/ }))

    // Act
    await userEvent.click(kappa.getByRole('link', { name: 'Open Kappa Logistics' }))

    // Assert
    expect(await screen.findByText(`Page at /compliance/applications/${KAPPA}`)).toBeTruthy()
  })

  it('opens an unclaimed case without claiming it', async () => {
    // Arrange
    renderQueue({ tab: 'unassigned' })
    const sigma = within(await screen.findByRole('row', { name: /Sigma Remit/ }))
    await userEvent.click(sigma.getByRole('button', { name: 'More actions for Sigma Remit' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Open without claiming' }))

    // Assert
    expect(await screen.findByText('Page at /compliance/applications/sigma')).toBeTruthy()
  })
})
