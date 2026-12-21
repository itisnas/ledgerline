import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

// These start signed out, not from the signed-in session the other specs share.
test.use({ storageState: { cookies: [], origins: [] } })

test('forgot password from sign-in, with the email already typed, then back to sign in', async ({ page }) => {
  // Arrange
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill('nadia@ledgerline.io')

  // Act
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await page.getByRole('button', { name: 'Send reset link' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your email')
  await expect(page.getByRole('status')).toHaveText('If an account exists for nadia@ledgerline.io, we’ve sent a link.')
  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in')
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the reset page does not shift as it loads', async ({ page }) => {
      // Arrange
      await page.goto('/forgot-password')
      await trackLayoutShift(page)

      // Act
      await page.reload()
      await page.getByRole('heading', { name: 'Reset your password' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
