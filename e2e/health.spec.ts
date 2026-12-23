import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

async function setHealth(page: Page, mode: string, service?: string) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Demo controls' })
  await sheet.getByRole('button', { name: mode, exact: true }).click()
  if (service) await sheet.getByRole('button', { name: service, exact: true }).click()
  await expect(sheet.getByRole('button', { name: mode, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
}

const connection = (page: Page) => page.getByRole('status', { name: 'Connection' })

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: Down shows the danger banner without moving layout, recovery shows the toast`, async ({ page }) => {
    // Arrange
    await page.emulateMedia({ colorScheme: theme })
    await trackLayoutShift(page)
    await page.goto('/e/acme/payments')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Payments')
    const heading = await page.getByRole('heading', { level: 1 }).boundingBox()

    // Act and assert: the backend goes down, then recovers.
    await setHealth(page, 'Down')
    const banner = connection(page)
    await expect(banner).toContainText('We can’t reach Ledgerline right now. Showing data from')
    await expect(banner).toContainText(/\d\d:\d\d\. Retrying in \d+s…/)
    await expect(banner).toContainText(/Retrying in \d+s…/)
    await expect(page.getByRole('status').filter({ hasText: 'Outage' })).toBeVisible()
    expect(await page.getByRole('heading', { level: 1 }).boundingBox()).toEqual(heading)

    await setHealth(page, 'Healthy')
    await expect(page.getByText('You’re back online')).toBeVisible()
    await expect(banner).toHaveText('')
    await expect(page.getByRole('status').filter({ hasText: 'All systems normal' })).toBeVisible()
    expect(await layoutShift(page)).toBe(0)
  })
}

test('partial outage names the service; degraded warns; the mode survives a refresh', async ({ page }) => {
  await page.goto('/e/acme/payments')
  await setHealth(page, 'Partial outage', 'Payments')
  const banner = connection(page)
  await expect(banner).toHaveText('Payments are temporarily unavailable. Everything else is working.')
  await expect(page.getByRole('status').filter({ hasText: 'Degraded' })).toBeVisible()
  await setHealth(page, 'Degraded')
  await expect(banner).toHaveText('Some services are running slowly.')
  await page.reload()
  // Degraded slows every start-up request and fails some, which retry: the page can take many seconds to appear.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Payments', { timeout: 20_000 })
  await expect(banner).toHaveText('Some services are running slowly.')
})

test('Retry now checks again at once', async ({ page }) => {
  await page.goto('/e/acme/payments')
  await setHealth(page, 'Down')
  const health = page.waitForRequest((r) => r.url().endsWith('/api/v1/health'))
  await page.getByRole('button', { name: 'Retry now' }).click()
  await health
})

test('going offline shows the banner; coming back shows the toast', async ({ page, context }) => {
  await page.goto('/e/acme/payments')
  await expect(page.getByRole('status').filter({ hasText: 'All systems normal' })).toBeVisible()
  await context.setOffline(true)
  await expect(connection(page)).toContainText('You’re offline.')
  await context.setOffline(false)
  await expect(page.getByText('You’re back online')).toBeVisible()
})

test('loading the app while the backend is down shows a recoverable page, never a blank one', async ({ page }) => {
  test.setTimeout(60_000)
  // Arrange
  await page.goto('/e/acme')
  await setHealth(page, 'Down')

  // Act
  await page.reload()

  // Assert
  await expect(page.getByRole('heading', { name: 'We can’t reach Ledgerline right now' })).toBeVisible({
    timeout: 30_000,
  })
  await setHealth(page, 'Healthy')
  await page.getByRole('button', { name: 'Retry now' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
})
