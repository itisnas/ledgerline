import { expect, test, type Page } from '@playwright/test'
import { boxOf, expectNoLayoutShift, trackLayoutShift } from '../support/layout.ts'
import { BETA_OPERATIONS, THETA_MAIN, VENDORS } from '@/server/seeds/account-ids'
import { ACME, BETA, THETA } from '@/server/seeds/entity-ids'

// 1024px is the narrowest width the spec asks the app to work at.
test.use({ viewport: { width: 1024, height: 900 } })

const transferDialog = (page: Page) => page.getByRole('dialog', { name: 'Internal transfer' })

/** Opens the dialog and waits for it to finish growing in, so it's measured at rest. */
async function openTransfer(page: Page) {
  await page.getByRole('button', { name: 'Transfer', exact: true }).click()
  await transferDialog(page).evaluate((dialog) => Promise.all(dialog.getAnimations().map(({ finished }) => finished)))
}

/** Opens the dialog and answers it, ready to send. */
async function fillIn(page: Page) {
  await openTransfer(page)
  const dialog = transferDialog(page)
  await dialog.getByRole('radio', { name: /^Contractors/ }).check({ force: true })
  await dialog.getByRole('textbox', { name: 'Amount' }).fill('1,234.56')
  await dialog.getByRole('textbox', { name: 'Reference' }).fill('Contractor float')
}

for (const [family, entity, account] of [
  ['no sub-accounts', ACME, VENDORS],
  ['a sub-account', BETA, BETA_OPERATIONS],
  ['nowhere to transfer to', THETA, THETA_MAIN],
]) {
  test(`the transfer dialog keeps its frame from skeleton to form, with ${family}`, async ({ page }) => {
    // Arrange: the dialog held in its skeleton.
    await page.goto(`/entities/${entity}/accounts/${account}?state=loading`)
    await openTransfer(page)
    const loading = await boxOf(transferDialog(page))

    // Act
    await page.goto(`/entities/${entity}/accounts/${account}`)
    await openTransfer(page)

    // Assert
    await transferDialog(page).getByRole('textbox', { name: 'Amount' }).waitFor()
    expect(await boxOf(transferDialog(page))).toEqual(loading)
  })
}

test('the transfer dialog opens on its form, with no skeleton, once the page has loaded', async ({ page }) => {
  // Arrange
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}`, { waitUntil: 'networkidle' })
  await page.getByRole('table', { name: 'Balances' }).waitFor()

  // Act
  await page.getByRole('button', { name: 'Transfer', exact: true }).click()

  // Assert: at once, as a skeleton would stay for 300ms.
  await transferDialog(page).waitFor()
  expect(await transferDialog(page).getByRole('textbox', { name: 'Amount' }).isVisible()).toBe(true)
})

test('a transfer’s row is saved without moving anything', async ({ page }) => {
  // Arrange
  await trackLayoutShift(page)
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}`)
  await fillIn(page)
  // Under 0.03, the save gets one of the mock server's occasional 2s answers (src/server/latency.ts): a usual one can
  // come before the row is measured. What loads after it comes as usual, so a late shift still shows.
  const random = await page.evaluateHandle(() => Math.random)
  await page.evaluate(() => {
    Math.random = () => 0.02
  })

  // Act
  await page.getByRole('button', { name: 'Transfer 1,234.56 GBP' }).click()

  // Assert
  const row = page.getByRole('row', { name: /Just now Transfer to Contractors Saving…/ })
  const saving = await boxOf(row)
  await random.evaluate((usual) => {
    Math.random = usual
  })
  await expect(row).toBeHidden()
  const saved = page.getByRole('row', { name: /Transfer to Contractors .*1,234\.56 GBP/ })
  expect(await boxOf(saved)).toEqual(saving)
  await expectNoLayoutShift(page)
})

test('a double click on Transfer sends it once: the dialog takes a moment to fade out', async ({ page }) => {
  // Arrange
  await page.goto(`/entities/${ACME}/accounts/${VENDORS}`)
  await fillIn(page)

  // Act
  await page.getByRole('button', { name: 'Transfer 1,234.56 GBP' }).dblclick()

  // Assert
  await expect(page.getByText('Transfer made').first()).toBeVisible()
  await expect(page.getByText('Saving…')).toHaveCount(0)
  await expect(page.getByRole('row', { name: /1,234\.56 GBP/ })).toHaveCount(1)
})
