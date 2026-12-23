import { expect, test } from '@playwright/test'
import { enterCode, SIGNED_OUT } from '../support/steps.ts'

test.use({ storageState: SIGNED_OUT })

test('Journey 1 starts: Andrew signs in, enters the code, lands on the global dashboard', async ({ page }) => {
  // Arrange
  await page.goto('/sign-in')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText('We sent a code to •••• ••• 4821')).toBeVisible()

  // Act
  await enterCode(page, 'Verification code')

  // Assert
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Andrew.')
})

test('Nadia signs in and lands in the Compliance console', async ({ page }) => {
  // Arrange
  await page.goto('/sign-in')

  // Act
  await page.getByRole('button', { name: 'Sign in as Nadia (compliance)' }).click()
  await enterCode(page, 'Verification code')

  // Assert
  await expect(page).toHaveURL(/\/compliance$/)
  await expect(page.getByText('Internal · Ledgerline staff only')).toBeVisible()
})
