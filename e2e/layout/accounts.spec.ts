import { expect, test, type Locator } from '@playwright/test'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'

// 1024px is the narrowest width the spec asks the app to work at.
test.use({ viewport: { width: 1024, height: 900 } })

/** Where an element is drawn; one that isn't drawn fails the test. */
async function frameOf(locator: Locator) {
  const frame = await locator.boundingBox()
  if (!frame) throw new Error(`${locator} is not drawn`)

  return frame
}

test('an account card’s IBAN ends before its account number starts', async ({ page }) => {
  // Act
  await page.goto(`/entities/${ACME}/accounts`)

  // Assert
  const card = page.getByRole('article', { name: 'Vendors' })
  const iban = await frameOf(card.getByRole('button', { name: 'Copy Vendors IBAN' }))
  const accountNumber = await frameOf(card.getByRole('button', { name: 'Copy Vendors account number' }))
  expect(iban.x + iban.width).toBeLessThanOrEqual(accountNumber.x)
})

test('an account’s page fits the window, its details under its balances', async ({ page }) => {
  // Act
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}`)
  await page.getByRole('table', { name: 'Transactions in Vendors' }).waitFor()

  // Assert
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024)
  const balances = await frameOf(page.getByRole('region', { name: 'Balances' }))
  const details = await frameOf(page.getByRole('region', { name: 'Account details' }))
  expect(details.y).toBeGreaterThanOrEqual(balances.y + balances.height)
})
