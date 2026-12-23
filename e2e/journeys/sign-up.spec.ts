import { expect, test } from '@playwright/test'
import { enterCode, signUpAsSam } from '../support/steps.ts'

// Signs up on a browser Andrew used, so nothing of his can show through Sam's first visit.
test('Sam signs up, verifies his email and lands on his own first-time dashboard', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await expect(page.getByRole('table', { name: 'Your entities' }).getByRole('row')).toHaveCount(14)
  await signUpAsSam(page)

  // Act
  await enterCode(page, 'Email code')

  // Assert: with no reload, so anything of Andrew's still held in the page would show.
  await expect(page).toHaveURL(/\/\?view=new-user$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Ledgerline, Sam.')
  const application = page.getByRole('region', { name: 'Your application', exact: true })
  await expect(application).toContainText('Northlight Studio')
  await expect(application).toContainText('0 of 7 sections complete')
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('1 application')
})
