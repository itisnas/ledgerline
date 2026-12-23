import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

test('from the sidebar to Lambda Pay’s request, through the Applications page', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Applications' }).click()

  // Act
  const lambda = page.getByRole('article', { name: 'Lambda Pay' })
  await lambda.getByRole('link', { name: 'Go to Documents' }).click()

  // Assert
  await expect(page).toHaveURL(/\/onboarding\/lambda\/documents$/)
})

test('closed applications open their entity', async ({ page }) => {
  // Arrange
  await page.goto('/applications')

  // Act
  await page
    .getByRole('row', { name: /^Theta Group/ })
    .getByRole('link', { name: 'Open dashboard' })
    .click()

  // Assert
  await expect(page).toHaveURL(/\/e\/theta$/)
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Applications page does not shift as it loads', async ({ page }) => {
      // Arrange
      await page.goto('/applications')
      await trackLayoutShift(page)

      // Act
      await page.reload()
      await page.getByRole('table', { name: 'Closed' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
