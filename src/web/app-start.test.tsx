import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { StrictMode } from 'react'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'
import { signInAs } from '@/test/session'
import { waitForBackend } from '@/web/api/client'
import { createQueryClient } from '@/web/api/query-client'
import { routeTree } from './routeTree.gen'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => {
  reset()
  waitForBackend(Promise.resolve())
})

/** The app as main.tsx starts it, on `path`, in StrictMode, until `backend` is listening. */
function startOn(path: string, backend: Promise<void>) {
  waitForBackend(backend)

  const queryClient = createQueryClient()
  const router = createRouter({ routeTree, context: { queryClient }, history: createMemoryHistory({ initialEntries: [path] }) })

  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
}

const neverListening = () => new Promise<void>(() => {})

describe('the first moments after a refresh, before the mock backend answers', () => {
  it('draws the shell with everything that needs no data: the entity’s nav, the bell, the theme toggle', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/e/acme/payments', neverListening())

    // Assert
    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Payments', current: 'page' })).toBeDefined()
    expect(within(nav).getByRole('link', { name: 'Ledgerline home' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Notifications, 4 new' })).toBeDefined()
    expect(screen.getByRole('main', { name: 'Loading Ledgerline', busy: true })).toBeDefined()
    expect(screen.getByText('Portfolio recreation. All data is fictional.')).toBeDefined()
  })

  it('on a section page, draws its title and save bar too, with nothing to save yet', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/onboarding/mu/company-details', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: 'Company details' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Back to application overview' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Applications', current: 'page' })).toBeDefined()
    expect(screen.getAllByText(/^Section 2 of 7/)).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Save and exit' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Save and continue' })).toHaveProperty('disabled', true)
  })

  it('draws no shell on a page you open signed out', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/sign-in', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })

  it('then fills in the entity, the breadcrumb and the avatar, as the backend answers', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    startOn('/e/acme/payments', Promise.resolve())

    // Assert
    expect(await screen.findByRole('button', { name: 'Switch entity, current: Acme Corp, Administrator' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeDefined()
    expect(screen.queryByRole('main', { name: 'Loading Ledgerline' })).toBeNull()
  })
})
