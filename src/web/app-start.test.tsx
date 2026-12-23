import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { StrictMode } from 'react'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'
import { signInAs } from '@/test/session'
import { apiClient, waitForBackend } from '@/web/api/client'
import { createQueryClient } from '@/web/api/query-client'
import { PENDING_VIEWS } from '@/web/lib/pending-views'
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
  const router = createRouter({
    routeTree,
    context: { queryClient },
    ...PENDING_VIEWS,
    history: createMemoryHistory({ initialEntries: [path] }),
  })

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
    expect(screen.getByRole('region', { name: 'Loading Company details', busy: true })).toBeDefined()
  })

  it('on Verify your identity, which names the applicant, holds the place of its intro and end column', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/onboarding/mu/verify-identity', neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading Verify your identity', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Verify your identity' })).toBeDefined()
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('on an application’s overview, keeps a heading while the application loads', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/onboarding/mu', neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading application', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Application', level: 1 })).toBeDefined()
  })

  it('on a case in the review workspace, holds the place of the case column, the fields and the decision bar', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/compliance/applications/kappa', neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading case', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Application', level: 1 })).toBeDefined()
  })

  it('on a section page, draws what it says around the form, which needs no answers', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/onboarding/mu/company-details', neverListening())

    // Assert
    expect(await screen.findByText(/^Search Companies House and we’ll fill in what it holds/)).toBeDefined()
    expect(screen.getByRole('complementary', { name: 'Why we ask' })).toBeDefined()
  })

  it('on Applications, draws its title, New entity and the In progress heading', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/applications', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: 'Applications', level: 1 })).toBeDefined()
    expect(screen.getByRole('button', { name: 'New entity' })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'In progress' })).toBeDefined()
    expect(screen.getByRole('region', { name: 'Loading applications', busy: true })).toBeDefined()
  })

  it('on two-step verification, draws the page with nothing to type into until the code is sent', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/mfa', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: 'Two-step verification' })).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Verification code' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('region', { name: 'Loading two-step verification', busy: true })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })

  it('on verify email, draws the page with nothing to type or resend until the code is sent', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/verify-email', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: 'Verify your email' })).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Email code' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Resend code' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('region', { name: 'Loading verify email', busy: true })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })

  it('on an address that leads nowhere, draws the shell while it checks the session', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startOn('/nope', neverListening())

    // Assert
    expect(await screen.findByRole('main', { name: 'Loading Ledgerline', busy: true })).toBeDefined()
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
    expect(
      await screen.findByRole('button', { name: 'Switch entity, current: Acme Corp, Administrator' }),
    ).toBeDefined()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeDefined()
    expect(screen.queryByRole('main', { name: 'Loading Ledgerline' })).toBeNull()
  })
})

describe('moving between pages, once the app has loaded', () => {
  it('keeps the real shell while the next page loads, and draws that page’s loading view in it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    startOn('/applications', Promise.resolve())
    const kappa = await screen.findByRole('article', { name: /Kappa Logistics/ })

    // Act
    await userEvent.click(within(kappa).getByRole('link', { name: 'Open overview' }))

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading application', busy: true })).toBeDefined()
    expect(screen.queryByRole('main', { name: 'Loading Ledgerline' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeDefined()
  })
})

describe('signing out', () => {
  it('from the account menu, ends the session and opens the sign-in page with no shell', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    startOn('/', Promise.resolve())
    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    // Assert
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    const me = await apiClient.get(endpoints.me).catch((error: unknown) => error)
    expect(me).toMatchObject({ status: 401 })
  })
})
