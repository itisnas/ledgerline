import { expect, test, type Page } from '@playwright/test'

declare global {
  interface Window {
    __cls: number
  }
}

async function enterCode(page: Page) {
  await page.getByLabel('Digit 1 of 6').click()
  await page.keyboard.type('123456')
}

test('a signed-out visitor is sent to sign in', async ({ page }) => {
  // Act
  await page.goto('/e/acme/payments')

  // Assert
  await expect(page).toHaveURL(/\/sign-in$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in')
})

async function signInAsAndrew(page: Page) {
  await page.goto('/sign-in')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText('We sent a code to •••• ••• 4821')).toBeVisible()
}

test('Journey 1 starts: sign in, enter the code, land on the global dashboard', async ({ page }) => {
  // Arrange
  await signInAsAndrew(page)

  // Act
  await enterCode(page)

  // Assert
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
})

test('the session survives a refresh', async ({ page }) => {
  // Arrange
  await signInAsAndrew(page)
  await enterCode(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')

  // Act
  await page.reload()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
})

test('Nadia lands in the Compliance console', async ({ page }) => {
  // Arrange
  await page.goto('/sign-in')

  // Act
  await page.getByRole('button', { name: 'Sign in as Nadia (compliance)' }).click()
  await enterCode(page)

  // Assert
  await expect(page).toHaveURL(/\/compliance$/)
})

test('the code page without a sign-in first goes back to sign in', async ({ page }) => {
  // Act
  await page.goto('/mfa')

  // Assert
  await expect(page).toHaveURL(/\/sign-in$/)
})

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: sign in and the code page shift nothing`, async ({ page }) => {
    // Arrange
    await page.addInitScript((t) => {
      localStorage.setItem('ledgerline-theme', t)
      window.__cls = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__cls += (e as PerformanceEntry & { value: number }).value
      }).observe({ type: 'layout-shift', buffered: true })
    }, theme)
    await page.goto('/sign-in')
    await page.evaluate(() => document.fonts.ready)

    // Act
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()

    // Assert
    await expect(page.getByText('We sent a code to •••• ••• 4821')).toBeVisible()
    await page.waitForTimeout(500) // past any late layout work
    expect(await page.evaluate(() => window.__cls)).toBe(0)
  })
}
