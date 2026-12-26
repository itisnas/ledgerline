import { expect, test } from '@playwright/test'
import { KAPPA } from '@/server/seeds/entity-ids'

test('a declaration that can’t be changed doesn’t invite a click', async ({ page }) => {
  // Act
  await page.goto(`/onboarding/${KAPPA}/review`)

  // Assert
  const declaration = page.getByText(/^The information in this application is true and complete/)
  await expect(declaration).toHaveCSS('cursor', 'not-allowed')
})
