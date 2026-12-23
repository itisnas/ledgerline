import { expect, test } from '@playwright/test'
import { colourAt, layoutShift, PAPER, trackLayoutShift } from './support.ts'

const SHELL_ROUTES: [string, string][] = [
  ['/', 'Hello, Andrew.'],
  ['/applications', 'Applications'],
  ['/onboarding/mu', 'Mu Trading'],
  ['/onboarding/mu/entity-type', 'Entity type'],
  ['/onboarding/mu/live', 'You’re live'],
  ['/settings', 'Settings'],
  ['/legal', 'Legal'],
  ['/help', 'Help & Support'],
  ['/e/acme', 'Dashboard'],
  ['/e/acme/accounts', 'Accounts'],
  ['/e/acme/accounts/acc-vendors', 'Account'],
  ['/e/acme/payments', 'Payments'],
  ['/e/acme/payments/new', 'New payment'],
  ['/e/acme/payments/bulk', 'Bulk payment'],
  ['/e/acme/approvals', 'Approvals'],
  ['/e/acme/trades', 'Trades'],
  ['/e/acme/trades/new', 'New trade'],
  ['/e/acme/transactions', 'Transactions'],
  ['/e/acme/bills', 'Bills'],
  ['/e/acme/invoices', 'Invoices'],
  ['/e/acme/invoices/new', 'New invoice'],
  ['/e/acme/users', 'User admin'],
  ['/e/acme/payees', 'Payees'],
]
const AUTH_ROUTES: [string, string][] = [
  ['/sign-in', 'Sign in'],
  ['/sign-up', 'Create your account'],
  ['/forgot-password', 'Reset your password'],
]

test('every route opens inside the shell with its title', async ({ page }) => {
  for (const [path, title] of SHELL_ROUTES) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }), path).toHaveText(title)
    await expect(page.getByRole('navigation', { name: 'Main' }), path).toBeVisible()
  }
  for (const [path, title] of AUTH_ROUTES) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }), path).toHaveText(title)
    await expect(page.getByRole('navigation', { name: 'Main' }), path).toHaveCount(0)
  }
})

test('sidebar navigates client-side and marks the active item', async ({ page }) => {
  await page.goto('/e/acme')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.getByRole('link', { name: 'Payments' }).click()
  await expect(page).toHaveURL(/\/e\/acme\/payments$/)
  await expect(nav.getByRole('link', { name: 'Payments' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(/Acme Corp.*Payments/)
  await expect(nav.getByRole('link', { name: /Approvals/ })).toContainText('4')
})

test('the sidebar sits on the frame beside the inset page', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 900 })

  // Act
  await page.goto('/e/acme/payments')

  // Assert
  expect(await page.getByRole('navigation', { name: 'Main' }).boundingBox()).toEqual({
    x: 8,
    y: 8,
    width: 240,
    height: 884,
  })
})

test('collapsed, the sidebar is a floating rail the page clears', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/e/acme/payments')

  // Act
  await page.getByRole('banner').getByRole('button', { name: 'Collapse sidebar' }).click()

  // Assert: a 52px card 16px from the start edge, centred down the window, clear of the page title
  const rail = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!
  expect(rail.x).toBe(16)
  expect(rail.width).toBe(52)
  expect(rail.y + rail.height / 2).toBeCloseTo(450, 0)
  const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  expect(title.x).toBeGreaterThan(rail.x + rail.width)
})

test('the rail is remembered, labels its icons with tooltips, and expands again', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/e/acme/payments')
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await page.reload()
  const nav = page.getByRole('navigation', { name: 'Main' })
  // The shell draws before the page loads; hover once it has, as the starting shell is replaced then.
  await expect(page.getByRole('button', { name: /^Switch entity, current: Acme Corp/ })).toBeVisible()
  await nav.getByRole('link', { name: 'Trades' }).hover()
  await expect(page.getByRole('tooltip')).toHaveText('Trades')

  // Act
  await page.getByRole('button', { name: 'Expand sidebar' }).click()

  // Assert
  expect((await nav.boundingBox())!.width).toBe(240)
})

test('a new page opens at its top, though the last one was scrolled', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 400 })
  // Both pages' data is cached, so the second opens at once, with no loading view to shorten the page between them.
  await page.goto('/')
  await page.getByRole('heading', { level: 1, name: 'Hello, Andrew.' }).waitFor()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Applications' }).click()
  await page.getByRole('heading', { level: 1, name: 'Applications' }).waitFor()
  await page.getByText('Portfolio recreation. All data is fictional.').scrollIntoViewIfNeeded()
  await expect(page.getByRole('heading', { level: 1, name: 'Applications' })).not.toBeInViewport()

  // Act
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeInViewport()
})

test('below 1024px the sidebar opens as a sheet from the top bar', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 900, height: 800 })
  await page.goto('/e/acme/payments')
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)

  // Act
  await page.getByRole('banner').getByRole('button', { name: 'Expand sidebar' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Trades' }).click()

  // Assert: the link goes there, and the sheet closes behind it
  await expect(page).toHaveURL(/\/e\/acme\/trades$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('client users get 403 on compliance routes, unknown routes 404', async ({ page }) => {
  for (const path of ['/compliance', '/compliance/applications/app-kappa', '/compliance/audit']) {
    await page.goto(path)
    await expect(page.getByText('You don’t have access to this page'), path).toBeVisible()
  }
  for (const path of ['/nope', '/e/unknown-entity/payments']) {
    await page.goto(path)
    await expect(page.getByText('We can’t find that page'), path).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  }
})

test.describe('light system theme', () => {
  test.use({ colorScheme: 'light' })

  test('the theme toggle switches to dark, and it stays dark after a reload', async ({ page }) => {
    // Arrange
    await page.goto('/e/acme')
    // A point of bare page under the content.
    const paper = () => colourAt(page, 1255, 695)
    expect(await paper()).toBe(PAPER.light)

    // Act
    await page.getByRole('button', { name: 'Switch to dark theme' }).click()
    await page.reload()

    // Assert
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
    expect(await paper()).toBe(PAPER.dark)
  })
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} system theme`, () => {
    test.use({ colorScheme: theme })

    for (const path of ['/', '/e/acme/payments', '/nope']) {
      test(`CLS is 0 on ${path}`, async ({ page }) => {
        // Arrange
        await trackLayoutShift(page)

        // Act
        await page.goto(path)

        // Assert
        await page.waitForTimeout(500)
        expect(await layoutShift(page)).toBe(0)
      })
    }
  })
}
