import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'
import { apiClient, waitForBackend } from '@/web/api/client'
import { ACME, KAPPA, MU } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(() => {
  waitForBackend(Promise.resolve())
})

const neverListening = () => new Promise<void>(() => {})

describe('the first moments after a refresh, before the mock backend answers', () => {
  it('draws the shell with everything that needs no data: the entity’s nav, the bell without a count, the theme toggle', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp(`/entities/${ACME}/payments`, neverListening())

    // Assert
    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Payments', current: 'page' })).toBeDefined()
    expect(within(nav).getByRole('link', { name: 'Ledgerline home' })).toBeDefined()
    // Its count waits for the entity list, so it never shows a number the page then contradicts.
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeDefined()
    expect(screen.queryByRole('button', { name: /account menu$/ })).toBeNull()
    expect(screen.getByRole('main', { name: 'Loading Ledgerline', busy: true })).toBeDefined()
    expect(screen.getByText('Portfolio recreation. All data is fictional.')).toBeDefined()
  })

  it('on a section page, draws its title and save bar too, with nothing to save yet', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp(`/onboarding/${MU}/company-details`, neverListening())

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
    startApp(`/onboarding/${MU}/verify-identity`, neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading Verify your identity', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Verify your identity' })).toBeDefined()
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('on an application’s overview, keeps a heading while the application loads', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp(`/onboarding/${MU}`, neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading application', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Application', level: 1 })).toBeDefined()
  })

  it('on a case in the review workspace, holds the place of the case column, the fields and the decision bar', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp(`/compliance/applications/${KAPPA}`, neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading case', busy: true })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Application', level: 1 })).toBeDefined()
  })

  it('on a section page, draws what it says around the form, which needs no answers', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp(`/onboarding/${MU}/company-details`, neverListening())

    // Assert
    expect(await screen.findByText(/^Search Companies House and we’ll fill in what it holds/)).toBeDefined()
    expect(screen.getByRole('complementary', { name: 'Why we ask' })).toBeDefined()
  })

  it('on Applications, draws its title, New entity and the In progress heading', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp('/applications', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: 'Applications', level: 1 })).toBeDefined()
    expect(screen.getByRole('button', { name: 'New entity' })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'In progress' })).toBeDefined()
    expect(screen.getByRole('region', { name: 'Loading applications', busy: true })).toBeDefined()
  })

  it('on the live page, holds the place of the accounts that are opening', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp(`/onboarding/${KAPPA}/live`, neverListening())

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading your accounts', busy: true })).toBeDefined()
  })

  it('on two-step verification, draws the page with nothing to type into until the code is sent', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp('/mfa', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: 'Two-step verification' })).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Verification code' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('region', { name: 'Loading two-step verification', busy: true })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })

  it('on verify email, draws the page with nothing to type or resend until the code is sent', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp('/verify-email', neverListening())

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
    startApp('/nope', neverListening())

    // Assert
    expect(await screen.findByRole('main', { name: 'Loading Ledgerline', busy: true })).toBeDefined()
  })

  it.each(['/settings', '/'])('at %s, draws the console for staff who were here before', async (path) => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    startApp('/compliance')
    await screen.findByRole('heading', { name: 'Overview', level: 1 })
    cleanup()

    // Act
    startApp(path, neverListening())

    // Assert
    expect(await screen.findByRole('main', { name: 'Loading Ledgerline', busy: true })).toBeDefined()
    expect(screen.getByText('Internal · Ledgerline staff only')).toBeDefined()
  })

  it('at a console address, draws the client’s shell for a client who was here before', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    startApp('/settings')
    await screen.findByRole('heading', { name: 'Settings', level: 1 })
    cleanup()

    // Act
    startApp('/compliance', neverListening())

    // Assert
    expect(await screen.findByRole('main', { name: 'Loading Ledgerline', busy: true })).toBeDefined()
    expect(screen.queryByText('Internal · Ledgerline staff only')).toBeNull()
  })

  it('draws no shell on a page you open signed out', async () => {
    // Arrange: none, the app starts from nothing
    // Act
    startApp('/sign-in', neverListening())

    // Assert
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })

  it('then fills in the entity, the breadcrumb and the avatar, as the backend answers', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    startApp(`/entities/${ACME}/payments`)

    // Assert
    expect(await screen.findByRole('button', { name: 'Acme Corp, Administrator, switch entity' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Andrew Mensah, account menu' })).toBeDefined()
    expect(screen.queryByRole('main', { name: 'Loading Ledgerline' })).toBeNull()
  })
})

describe('moving between pages, once the app has loaded', () => {
  it('keeps the real shell while the next page loads, and draws that page’s loading view in it', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    startApp('/applications')
    const kappa = await screen.findByRole('article', { name: /Kappa Logistics/ })
    // The mock answers at once in tests, so the overview would race its own loading view: hold it until it's seen.
    let release = () => {}
    const seen = new Promise<void>((resolve) => (release = resolve))
    server.use(http.get(api('/applications/:id'), () => seen))

    // Act
    await userEvent.click(within(kappa).getByRole('link', { name: 'Open overview' }))

    // Assert
    expect(await screen.findByRole('region', { name: 'Loading application', busy: true })).toBeDefined()
    expect(screen.queryByRole('main', { name: 'Loading Ledgerline' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Andrew Mensah, account menu' })).toBeDefined()
    release()
  })
})

describe('signing out', () => {
  it('from the account menu, ends the session and opens the sign-in page with no shell', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    startApp('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Andrew Mensah, account menu' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    // Assert
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeDefined()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    const me = await apiClient.get(endpoints.me).catch((error: unknown) => error)
    expect(me).toMatchObject({ status: 401 })
  })
})
