import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { allApplications } from '@/server/store/applications'
import { storeResubmission } from '@/server/store/reviews'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { OverviewPage } from './overview-page'
import { LAMBDA } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

const statCard = (label: string) => screen.findByRole('region', { name: label })
/** The Unassigned and In review cards open the queue on their tab. */
const linkCard = (label: string) => screen.findByRole('link', { name: new RegExp(`^${label}`) })
const rowsOf = async (list: string) => within(await screen.findByRole('list', { name: list })).getAllByRole('listitem')

describe('Compliance overview', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderApp(<OverviewPage />)
    await rowsOf('My reviews')

    // Assert
    await expectNoAxeViolations(container)
  })

  it('while loading, every count and list is marked busy', async () => {
    // Arrange: the queue never arrives.
    server.use(http.get(api(endpoints.complianceQueue.path), () => delay('infinite')))

    // Act
    renderApp(<OverviewPage />)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy()
    const panels = ['Unassigned', 'In review', 'Waiting on client', 'SLA breaches', 'Decided this week']
    for (const name of [...panels, 'My reviews', 'Recently resubmitted']) {
      expect(screen.getByRole('region', { name, busy: true })).toBeTruthy()
    }
  })

  it('says whose day it is', async () => {
    // Act
    renderApp(<OverviewPage />)

    // Assert
    expect(await screen.findByText('Tuesday 15 December 2026 · Nadia Karim, Compliance lead')).toBeTruthy()
  })

  it('counts the queue as on the board, with the SLA breaches', async () => {
    // Act
    renderApp(<OverviewPage />)

    // Assert
    expect((await linkCard('Unassigned')).getAttribute('href')).toBe('/compliance/applications?tab=unassigned')
    expect((await statCard('Unassigned')).textContent).toBe('Unassigned2Oldest waiting 3 days')
    expect((await statCard('In review')).textContent).toBe('In review21 yours, 1 Owen’s')
    expect((await statCard('Waiting on client')).textContent).toBe('Waiting on client1Lambda Pay, since 12/12/26')
    expect((await statCard('SLA breaches')).textContent).toBe('SLA breaches1In review over 3 working days')
    expect((await statCard('Decided this week')).textContent).toBe('Decided this week43 approved, 1 rejected')
  })

  it('lists Nadia’s open reviews, with Kappa over the SLA', async () => {
    // Act
    renderApp(<OverviewPage />)
    const rows = await rowsOf('My reviews')

    // Assert
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Kappa Logistics'),
      expect.stringContaining('Lambda Pay'),
    ])
    expect(rows[0].textContent).toContain('5 days · over SLA')
    expect(rows[1].textContent).toContain('3 days with the client')
    expect(rows[1].textContent).toContain('Waiting on client')
  })

  it('names a waiting case’s requests when its time is reached by keyboard', async () => {
    // Arrange
    const user = userEvent.setup()
    renderApp(<OverviewPage />)
    const lambda = (await rowsOf('My reviews'))[1]

    // Act
    while (!lambda.contains(document.activeElement)) await user.tab()

    // Assert
    expect((await screen.findByRole('tooltip')).textContent).toBe(
      '2 requests sent 12/12/26, with the client for 3 days',
    )
  })

  // A list wider than its card scrolls sideways; a keyboard can scroll only what it can focus.
  it('scrolls each list by keyboard: Tab stops on its scroll area, a region of its own', async () => {
    // Arrange
    const user = userEvent.setup()
    renderApp(<OverviewPage />)
    const list = await screen.findByRole('list', { name: 'Recently resubmitted' })

    // Act
    const reached = (focused: Element) =>
      focused !== document.body && (focused.contains(list) || list.contains(focused))
    while (!reached(document.activeElement ?? document.body)) await user.tab()

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Recently resubmitted list' }))
  })

  it('lists Rho’s resubmission with its one changed field', async () => {
    // Act
    renderApp(<OverviewPage />)
    const [rho] = await rowsOf('Recently resubmitted')

    // Assert
    expect(rho.textContent).toContain('Rho Analytics')
    expect(rho.textContent).toContain('14/12/26 at 16:20')
    expect(rho.textContent).toContain('1 field changed')
    expect(rho.textContent).toContain('Owen Price')
  })

  it('says when a resubmission changed nothing', async () => {
    // Arrange
    const seeded = allApplications().find((application) => application.id === LAMBDA)
    if (!seeded) throw new Error('No Lambda Pay seeded')
    storeResubmission(seeded, '2026-12-15T10:00:00Z')

    // Act
    renderApp(<OverviewPage />)
    const [lambda] = await rowsOf('Recently resubmitted')

    // Assert
    expect(within(lambda).getByText('Nothing changed')).toBeTruthy()
  })

  it('opens the queue on a search', async () => {
    // Arrange
    const { router } = renderApp(<OverviewPage />)

    // Act
    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Search applications by name or ID' }),
      'sigma{Enter}',
    )

    // Assert
    expect(router.state.location.href).toBe('/compliance/applications?q=sigma')
  })

  it('says so when nothing is assigned to you or resubmitted', async () => {
    // Arrange
    server.use(http.get(api('/compliance/queue'), () => HttpResponse.json([])))

    // Act
    renderApp(<OverviewPage />)

    // Assert
    expect(await screen.findByText('Nothing is assigned to you.')).toBeTruthy()
    expect(screen.getByText('No application has come back from its client.')).toBeTruthy()
  })

  it('offers a retry when the queue can’t load', async () => {
    // Arrange
    server.use(http.get(api('/compliance/queue'), () => unavailable('Service unavailable')))

    // Act
    renderApp(<OverviewPage />)

    // Assert
    expect((await screen.findAllByRole('button', { name: 'Retry' })).length).toBeGreaterThan(0)
  })
})
