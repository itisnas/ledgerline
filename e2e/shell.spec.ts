import { expect, test } from '@playwright/test'

declare global {
  interface Window {
    __cls: number
  }
}

const SHELL_ROUTES: [string, string][] = [
  ['/', 'Dashboard'],
  ['/applications', 'Applications'],
  ['/onboarding/app-mu', 'Application'],
  ['/onboarding/app-mu/business', 'Application section'],
  ['/onboarding/app-mu/live', 'You’re live'],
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
  ['/verify-email', 'Verify your email'],
  ['/forgot-password', 'Reset your password'],
  ['/mfa', 'Two-step verification'],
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

test('sidebar fills the height and collapses to a remembered 72px rail', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/e/acme/payments')
  const nav = page.getByRole('navigation', { name: 'Main' })
  expect((await nav.boundingBox())!.height).toBe(900)
  expect((await nav.boundingBox())!.width).toBe(240)
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  expect((await nav.boundingBox())!.width).toBe(72)
  await page.reload()
  expect((await nav.boundingBox())!.width).toBe(72)
  // Rail items keep an accessible name and show a tooltip.
  await nav.getByRole('link', { name: 'Trades' }).hover()
  await expect(page.locator('[data-slot=tooltip-content]')).toHaveText('Trades')
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  expect((await nav.boundingBox())!.width).toBe(240)
})

test('below 1024px the sidebar is always the rail, with no toggle that would do nothing', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 900, height: 800 })

  // Act
  await page.goto('/e/acme/payments')

  // Assert
  const nav = page.getByRole('navigation', { name: 'Main' })
  expect((await nav.boundingBox())!.width).toBe(72)
  await expect(page.getByRole('button', { name: /(Collapse|Expand) sidebar/ })).toHaveCount(0)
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

test('theme toggle switches and persists', async ({ page }) => {
  await page.addInitScript(() => localStorage.getItem('ledgerline-theme') ?? localStorage.setItem('ledgerline-theme', 'light'))
  await page.goto('/e/acme')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

for (const theme of ['light', 'dark'] as const) {
  for (const path of ['/', '/e/acme/payments', '/nope']) {
    test(`CLS is 0 on ${path} (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem('ledgerline-theme', t)
        window.__cls = 0
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.__cls += (e as PerformanceEntry & { value: number }).value
        }).observe({ type: 'layout-shift', buffered: true })
      }, theme)
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(500)
      expect(await page.evaluate(() => window.__cls)).toBe(0)
    })
  }
}
