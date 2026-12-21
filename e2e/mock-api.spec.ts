import { expect, test } from '@playwright/test'

// The preview server has no API behind it, so a working page proves the service worker answers.
test('the production build runs on the mock API in the browser', async ({ page }) => {
  // Act
  await page.goto('/e/acme')
  await page.getByRole('button', { name: 'Account menu' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
  await expect(page.getByRole('status').filter({ hasText: 'All systems normal' })).toBeVisible()
  await expect(page.getByRole('menu')).toContainText('Andrew Mensah')
  await expect(page.getByRole('menu')).toContainText('andrew@acmecorp.co.uk')
})
