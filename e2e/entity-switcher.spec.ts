import { expect, test } from '@playwright/test'

test('search the switcher and jump to an entity', async ({ page }) => {
  // Arrange
  await page.goto('/e/acme')
  await page.getByRole('button', { name: /^Switch entity/ }).click()

  // Act
  await page.getByRole('searchbox', { name: 'Search entities' }).fill('gam')
  await page.getByRole('link', { name: /^Gamma Services/ }).click()

  // Assert
  await expect(page).toHaveURL(/\/e\/gamma$/)
  await expect(page.getByRole('button', { name: /^Switch entity, current: Gamma Services/ })).toBeVisible()
})
