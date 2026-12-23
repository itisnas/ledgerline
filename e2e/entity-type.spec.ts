import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

test('Mu Trading becomes a fintech: its licence saves on its own, and “Save and continue” moves on', async ({
  page,
}) => {
  // Arrange
  await page.goto('/onboarding/mu')
  await page.getByRole('link', { name: 'Review Entity type' }).click()
  await page.getByRole('radio', { name: /^Fintech/ }).click()
  const licence = page.getByRole('region', { name: 'Your licence' })
  await licence.getByRole('combobox', { name: 'Licence type' }).click()
  await page.getByRole('option', { name: 'E-money institution (EMI)' }).click()
  await licence.getByRole('combobox', { name: 'Regulator' }).click()
  await page.getByRole('option', { name: 'Financial Conduct Authority (UK)' }).click()
  await licence.getByRole('textbox', { name: 'Licence or firm reference number' }).fill('900123')
  await licence.getByRole('button', { name: 'Yes, safeguarded' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Last saved' })).toHaveText(/^Last saved \d\d:\d\d$/)

  // Act
  await page.getByRole('button', { name: 'Save and continue' }).click()

  // Assert
  await expect(page).toHaveURL(/\/onboarding\/mu\/company-details$/)
  await page.getByRole('link', { name: 'Mu Trading' }).click()
  await expect(page.getByText('Fintech (EMI)')).toBeVisible()
})

test('a section sits under its application: breadcrumb and sidebar', async ({ page }) => {
  // Act
  await page.goto('/onboarding/mu/entity-type')

  // Assert
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(
    /^Applications.*Mu Trading.*Entity type$/,
  )
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Applications' })).toHaveAttribute('aria-current', 'page')
})

test('the save buttons stay in view at the bottom of the window', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1280, height: 720 })

  // Act
  await page.goto('/onboarding/lambda/entity-type')

  // Assert
  await expect(page.getByRole('button', { name: 'Save and continue' })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Save and exit' })).toBeInViewport()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Entity type page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/lambda/entity-type')
      await page.getByRole('heading', { level: 1, name: 'Entity type' }).waitFor()

      // Act
      await page.reload()
      await page.getByRole('region', { name: 'Your licence' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
