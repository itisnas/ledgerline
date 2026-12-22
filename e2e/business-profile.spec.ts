import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

test('Mu Trading adds a country it pays, changes its volume and moves on', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/business-profile')
  await page.getByRole('button', { name: 'Add country' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'France' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('radio', { name: '500k–2m' }).check()

  // Act
  await page.getByRole('button', { name: 'Save and continue' }).click()

  // Assert
  await expect(page).toHaveURL(/\/onboarding\/mu\/people$/)
  await page.goto('/onboarding/mu/business-profile')
  await expect(page.getByRole('button', { name: 'Remove France' })).toBeVisible()
  await expect(page.getByRole('radio', { name: '500k–2m' })).toBeChecked()
})

test('a new entity that skips every question is told what to fix', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await page.getByRole('button', { name: 'New entity' }).first().click()
  await page.getByRole('link', { name: /Business profile$/ }).click()

  // Act
  await page.getByRole('button', { name: 'Save and continue' }).click()

  // Assert
  const summary = page.getByRole('alert', { name: /fixing before you can continue/ })
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('heading')).toHaveText('8 things need fixing before you can continue')
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Business profile page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu/business-profile')
      await page.getByRole('heading', { level: 1, name: 'Business profile' }).waitFor()

      // Act
      await page.reload()
      await page.getByRole('group', { name: 'Countries you’ll pay or get paid from' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
