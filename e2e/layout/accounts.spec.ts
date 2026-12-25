import { expect, test, type Locator } from '@playwright/test'
import { drawnRows, expectRowsAligned } from '../support/layout.ts'
import { CONTRACTORS, THETA_MAIN, VENDORS } from '@/server/seeds/account-ids'
import { ACME, THETA } from '@/server/seeds/entity-ids'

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
  const iban = await frameOf(card.getByRole('button', { name: /copy Vendors IBAN$/ }))
  const accountNumber = await frameOf(card.getByRole('button', { name: /copy Vendors account number$/ }))
  expect(iban.x + iban.width).toBeLessThanOrEqual(accountNumber.x)
})

test('an account’s page fits the window, its details under its balances', async ({ page }) => {
  // Act
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}`)
  await page.getByRole('table', { name: 'Transactions in Vendors' }).waitFor()

  // Assert
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024)
  const balances = await frameOf(page.getByRole('region', { name: 'Balances', exact: true }))
  const details = await frameOf(page.getByRole('region', { name: 'Account details' }))
  expect(details.y).toBeGreaterThanOrEqual(balances.y + balances.height)
})

// The panels' loading frames come from the page held in its skeleton: a fast run may never show one in passing.
for (const [ledger, entity, account, name] of [
  ['a full ledger', ACME, VENDORS, 'Vendors'],
  ['a short ledger', ACME, CONTRACTORS, 'Contractors'],
  ['an empty ledger', THETA, THETA_MAIN, 'Main account'],
]) {
  test(`the transactions panel keeps its frame from skeleton to content, on ${ledger}`, async ({ page }) => {
    // Arrange: the panel held in its skeleton.
    const transactions = page.getByRole('region', { name: `Transactions in ${name}`, exact: true })
    await page.goto(`/entities/${entity}/accounts/${account}?state=loading`)
    await expect(transactions).toHaveAttribute('aria-busy', 'true')
    const loading = await frameOf(transactions)

    // Act
    await page.goto(`/entities/${entity}/accounts/${account}`)

    // Assert
    await page.getByRole('table', { name: `Transactions in ${name}` }).waitFor()
    await expect(transactions).toHaveAttribute('aria-busy', 'false')
    expect(await frameOf(transactions)).toEqual(loading)
  })
}

test('every account card keeps its size from skeleton to content: what follows the cards stays put', async ({
  page,
}) => {
  // Arrange: every card held in its skeleton.
  const footer = page.getByRole('contentinfo')
  await page.goto(`/entities/${ACME}/accounts?state=loading`)
  await footer.waitFor()
  const loading = await frameOf(footer)

  // Act
  await page.goto(`/entities/${ACME}/accounts`)

  // Assert
  await page.getByRole('article', { name: 'Treasury, pending' }).waitFor()
  expect(await frameOf(footer)).toEqual(loading)
})

test('each skeleton row of an account’s transactions is drawn where its transaction is', async ({ page }) => {
  // Arrange: the panel held in its skeleton.
  const transactions = page.getByRole('region', { name: 'Transactions in Vendors', exact: true })
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}?state=loading`)
  await expect(transactions).toHaveAttribute('aria-busy', 'true')
  const skeleton = await transactions.screenshot({ animations: 'disabled' })

  // Act
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}`)
  await expect(transactions).toHaveAttribute('aria-busy', 'false')
  const content = await transactions.screenshot({ animations: 'disabled' })

  // Assert
  const [placeholders, lines] = await drawnRows(page, skeleton, content)
  expectRowsAligned('Transactions in Vendors', placeholders, lines)
})
