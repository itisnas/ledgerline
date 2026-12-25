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
  await expect(page.getByRole('status').filter({ hasText: 'All systems normal' })).toBeVisible()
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

test.describe('a busy button’s spinner', () => {
  test('turns', async ({ page }) => {
    // Act
    await page.goto('/design-system')

    // Assert
    expect(await runningAnimations(page.getByRole('button', { name: 'Submitting…' }))).toBe(1)
  })

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('stands still', async ({ page }) => {
      // Act
      await page.goto('/design-system')

      // Assert
      expect(await runningAnimations(page.getByRole('button', { name: 'Submitting…' }))).toBe(0)
    })
  })
})
