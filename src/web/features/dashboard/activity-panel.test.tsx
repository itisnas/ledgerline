import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { renderApp } from '@/test/render-app'
import { DEMO_EMAIL } from '@/contract'
import { signInAs } from '@/test/session'
import { ActivityPanel } from './activity-panel'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.andrew)
})

const list = () => screen.findByRole('list', { name: 'Recent activity' })

describe('Recent activity', () => {
  it('lists the 8 newest events, each with its entity and time', async () => {
    // Act
    renderApp(<ActivityPanel />)

    // Assert
    const items = within(await list()).getAllByRole('listitem')
    expect(items).toHaveLength(8)
    expect(items[0].textContent).toBe(
      'Payment PAY-10477 failed · Beneficiary account closedAcme Corp · 14/12/26 at 09:41',
    )
  })

  it('while loading, the panel is marked busy', async () => {
    // Arrange: the events never arrive.
    server.use(http.get(api('/activity'), () => delay('infinite')))

    // Act
    renderApp(<ActivityPanel />)

    // Assert
    const panel = await screen.findByRole('region', { name: 'Recent activity' })
    expect(panel.getAttribute('aria-busy')).toBe('true')
  })

  it('if it fails to load, Retry tries again', async () => {
    // Arrange
    server.use(http.get(api('/activity'), () => unavailable('Service unavailable'), { once: true }))
    renderApp(<ActivityPanel />)
    expect((await screen.findByRole('alert')).textContent).toContain('We couldn’t load recent activity.')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await list()).toBeDefined()
  })

  it('with nothing yet, it says so', async () => {
    // Arrange
    server.use(http.get(api('/activity'), () => HttpResponse.json([])))

    // Act
    renderApp(<ActivityPanel />)

    // Assert
    expect(await screen.findByText('No activity yet')).toBeDefined()
  })
})
