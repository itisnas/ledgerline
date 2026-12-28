import { expect, test, type Locator } from '@playwright/test'
import { ACME } from '@/server/seeds/entity-ids'

// The preview server has no API behind it, so a working page proves the service worker answers.
test('the production build runs on the mock API in the browser', async ({ page }) => {
  // Act
  await page.goto(`/entities/${ACME}`)
  await page.getByRole('button', { name: 'Account menu' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme Corp')
  await expect(page.getByRole('status').filter({ hasText: 'All systems normal' })).toBeVisible()
  await expect(page.getByRole('menu')).toContainText('Andrew Mensah')
  await expect(page.getByRole('menu')).toContainText('andrew@acmecorp.co.uk')
})

test('the site publishes its API as an OpenAPI document', async ({ page }) => {
  // Act
  const response = await page.goto('/openapi.json')

  // Assert
  expect(response?.status()).toBe(200)
  const document = await response?.json()
  expect(document.openapi).toBe('3.1.0')
  expect(Object.keys(document.paths)).toContain('/entities')
})

test('going offline shows the banner; coming back shows the toast', async ({ page, context }) => {
  // Arrange
  await page.goto(`/entities/${ACME}/payments`)
  // The signed-in user's menu needs an answer from the mock backend, which can't finish loading once offline. The
  // sidebar's "All systems normal" shows before that.
  await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByRole('status', { name: 'Connection' })).toContainText('You’re offline.')

  // Act
  await context.setOffline(false)

  // Assert
  await expect(page.getByText('You’re back online')).toBeVisible()
})

/** How many animations run in a control, its own and its children's: a spinner's turn is one. */
const runningAnimations = (control: Locator) =>
  control.evaluate((element) => element.getAnimations({ subtree: true }).length)

test('a busy button’s spinner turns, and stands still with reduced motion', async ({ page }) => {
  // Arrange
  await page.goto('/design-system')
  const busy = page.getByRole('button', { name: 'Submitting…' })
  expect(await runningAnimations(busy)).toBe(1)

  // Act
  await page.emulateMedia({ reducedMotion: 'reduce' })

  // Assert
  expect(await runningAnimations(busy)).toBe(0)
})
