import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, type Service } from '@/contract'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, KAPPA, MU } from '@/server/seeds/entity-ids'
import { saveHealth } from '@/server/store/demo'
import { mainNav } from '@/test/landmarks'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'

startMockServer()

describe('as a client', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it.each([
    ['/', 'Hello, Andrew.'],
    [`/entities/${ACME}`, 'Acme Corp'],
  ])('an onboarding outage leaves %s working', async (path, heading) => {
    // Arrange
    saveHealth({ mode: 'partial', partialService: 'onboarding', schedule: null })

    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: heading }, { timeout: 3000 })).toBeTruthy()
  })

  it.each<Service>(['onboarding', 'payments', 'fx'])(
    'a %s outage leaves an entity’s accounts working',
    async (service) => {
      // Arrange
      saveHealth({ mode: 'partial', partialService: service, schedule: null })

      // Act
      startApp(`/entities/${ACME}/accounts`)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'Accounts' }, { timeout: 3000 })).toBeTruthy()
      expect(await screen.findByRole('article', { name: 'Clients' })).toBeTruthy()
    },
  )

  it('an outage the presenter left on is still on when the app starts again: the banner warns, the sidebar says so', async () => {
    // Arrange
    saveHealth({ mode: 'partial', partialService: 'fx', schedule: null })

    // Act
    startApp(`/entities/${ACME}`)

    // Assert
    // The whole app starts first, then its first health check: slower than one wait allows on CI.
    expect(await screen.findByRole('heading', { level: 1, name: 'Acme Corp' }, { timeout: 3000 })).toBeTruthy()
    const nav = await mainNav()
    expect(await nav.findByText('Degraded', undefined, { timeout: 3000 })).toBeTruthy()
    expect(screen.getByRole('status', { name: 'Connection' }).textContent).toBe(
      'FX quotes are temporarily unavailable. Everything else is working.',
    )
  })

  it.each([
    ['/', 'Hello, Andrew.'],
    ['/applications', 'Applications'],
    [`/onboarding/${MU}`, 'Mu Trading'],
    [`/onboarding/${MU}/entity-type`, 'Entity type'],
    ['/settings', 'Settings'],
    ['/legal', 'Legal'],
    ['/help', 'Help & Support'],
    [`/entities/${ACME}`, 'Acme Corp'],
    [`/entities/${ACME}/accounts`, 'Accounts'],
    [`/entities/${ACME}/accounts/${VENDORS}`, 'Vendors'],
    [`/entities/${ACME}/payments`, 'Payments'],
    [`/entities/${ACME}/payments/new`, 'New payment'],
    [`/entities/${ACME}/payments/bulk`, 'Bulk payment'],
    [`/entities/${ACME}/approvals`, 'Approvals'],
    [`/entities/${ACME}/trades`, 'Trades'],
    [`/entities/${ACME}/trades/new`, 'New trade'],
    [`/entities/${ACME}/transactions`, 'Transactions'],
    [`/entities/${ACME}/bills`, 'Bills'],
    [`/entities/${ACME}/invoices`, 'Invoices'],
    [`/entities/${ACME}/invoices/new`, 'New invoice'],
    [`/entities/${ACME}/users`, 'User admin'],
    [`/entities/${ACME}/payees`, 'Payees'],
  ])('%s opens inside the shell, titled %s', async (path, title) => {
    // Arrange: nothing, the address alone

    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
    expect(await mainNav()).toBeTruthy()
  })

  it.each(['/compliance', `/compliance/applications/${KAPPA}`, '/compliance/audit'])(
    'gets no access to the console’s %s',
    async (path) => {
      // Arrange: nothing, the address alone

      // Act
      startApp(path)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeTruthy()
      expect(screen.queryByText('Internal · Ledgerline staff only')).toBeNull()
      await waitFor(() => expect(document.title).toMatch(/^No access · /))
    },
  )

  it.each(['/nope', '/entities/unknown-entity/payments', `/entities/${MU}`, `/entities/${ACME}/accounts/acc-nope`])(
    'finds nothing at %s, inside the shell (an application has no banking pages yet)',
    async (path) => {
      // Arrange: nothing, the address alone

      // Act
      startApp(path)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'We can’t find that page' })).toBeTruthy()
      expect(await mainNav()).toBeTruthy()
      await waitFor(() => expect(document.title).toMatch(/^Page not found · /))
    },
  )

  it.each([
    ['/compliance', 'You don’t have access to this page'],
    ['/nowhere', 'We can’t find that page'],
  ])('%s offers the way back to the dashboard', async (path, heading) => {
    // Arrange
    startApp(path)
    await screen.findByRole('heading', { level: 1, name: heading })

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Back to dashboard' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeTruthy()
  })

  it('a page that isn’t built yet says so, without the slice that brings it', async () => {
    // Act
    startApp(`/entities/${ACME}/payments`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Payments' })).toBeTruthy()
    expect(screen.getByText('Coming soon')).toBeTruthy()
    expect(screen.getByText('We’re still building this page.')).toBeTruthy()
  })
})
