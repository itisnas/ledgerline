import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

test('from the dashboard to Mu Trading’s overview, then into a section', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await page.getByRole('link', { name: 'Mu Trading' }).click()

  // Act
  await page.getByRole('link', { name: 'Continue People' }).click()

  // Assert
  await expect(page).toHaveURL(/\/onboarding\/mu\/people$/)
})

test('New entity starts a draft and opens its overview', async ({ page }) => {
  // Arrange
  await page.goto('/applications')

  // Act
  await page.getByRole('button', { name: 'New entity' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1, name: 'New entity' })).toBeVisible()
  await expect(page.getByRole('img', { name: '0% of sections complete' })).toBeVisible()
})

test('the overview sits under Applications: breadcrumb and sidebar', async ({ page }) => {
  // Act
  await page.goto('/onboarding/mu')

  // Assert
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(breadcrumb).toHaveText(/^Applications.*Mu Trading$/)
  await expect(breadcrumb.getByRole('link', { name: 'Applications' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Applications' })).toHaveAttribute('aria-current', 'page')
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the overview does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu')
      await page.getByRole('heading', { level: 1, name: 'Mu Trading' }).waitFor()

      // Act
      await page.reload()
      await page.getByRole('region', { name: 'What happens next' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
