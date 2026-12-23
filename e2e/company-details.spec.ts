import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

test('Mu Trading finds itself on Companies House, adds how it trades and moves on (Journey 1)', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu')
  await page.getByRole('link', { name: /Company details$/ }).click()
  await page.getByRole('combobox', { name: 'Country of incorporation' }).click()
  await page.getByRole('option', { name: 'United Kingdom' }).click()
  await page.getByRole('combobox', { name: 'Find your company' }).fill('Mu Trading')
  await page.getByRole('option', { name: /MU TRADING LTD/ }).click()
  await page.getByRole('textbox', { name: 'Trading name' }).fill('Mu Trading')
  await page.getByRole('textbox', { name: 'Business phone' }).fill('113 496 0712')

  // Act
  await page.getByRole('button', { name: 'Save and continue' }).click()

  // Assert
  await expect(page).toHaveURL(/\/onboarding\/mu\/people$/)
  await page.goto('/onboarding/mu')
  await expect(page.getByRole('heading', { level: 2, name: '3 of 7 sections complete' })).toBeVisible()
})

test('“Save and continue” with a bad website lists it, and its link puts the cursor in the field', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/company-details')
  await page.getByRole('textbox', { name: 'Website' }).fill('mutrading')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  const summary = page.getByRole('alert', { name: /fixing before you can continue/ })
  await expect(summary).toBeFocused()

  // Act
  await summary.getByRole('link', { name: /Website/ }).click()

  // Assert
  await expect(page.getByRole('textbox', { name: 'Website' })).toBeFocused()
  await expect(page).toHaveURL(/\/onboarding\/mu\/company-details$/)
})

test('on a wide window the save bar spans the main area, under the disclaimer (canvas OnbS2Company)', async ({
  page,
}) => {
  // Arrange
  const shellPadding = 24
  await page.setViewportSize({ width: 2000, height: 900 })
  await page.goto('/onboarding/mu/company-details')
  const saveState = page.getByText(/^Section 2 of 7 · (Last saved|Saving)/)
  const disclaimer = page.getByText('Portfolio recreation. All data is fictional.')
  // The disclaimer draws with the shell, before the page that pushes it down.
  await expect(saveState).toBeVisible()

  // Act
  await disclaimer.scrollIntoViewIfNeeded()

  // Assert: the disclaimer's line spans the main area, from the sidebar to the window's edge or scrollbar
  const area = await disclaimer.boundingBox()
  const state = await saveState.boundingBox()
  const next = await page.getByRole('button', { name: 'Save and continue' }).boundingBox()
  expect(state!.x).toBeCloseTo(area!.x + shellPadding, 0)
  expect(next!.x + next!.width).toBeCloseTo(area!.x + area!.width - shellPadding, 0)
  expect(area!.y + area!.height).toBeLessThan(next!.y)
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Company details page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu/company-details')
      await page.getByRole('heading', { level: 1, name: 'Company details' }).waitFor()

      // Act
      await page.reload()
      await page.getByRole('combobox', { name: 'Country of incorporation' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
