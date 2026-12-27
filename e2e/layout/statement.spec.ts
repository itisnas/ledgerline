import { expect, test, type Page } from '@playwright/test'
import { boxOf } from '../support/layout.ts'
import { CONTRACTORS, GAMMA_CLIENT_FUNDS } from '@/server/seeds/account-ids'
import { ACME, GAMMA } from '@/server/seeds/entity-ids'

// 1024px is the narrowest width the spec asks the app to work at.
test.use({ viewport: { width: 1024, height: 900 } })

const statementDialog = (page: Page) => page.getByRole('dialog', { name: 'Download statement' })

/** Opens the dialog and waits for it to finish growing in, so it's measured at rest. */
async function openStatement(page: Page) {
  await page.getByRole('button', { name: 'Download statement' }).click()
  await statementDialog(page).evaluate((dialog) => Promise.all(dialog.getAnimations().map(({ finished }) => finished)))
}

for (const [holding, entity, account] of [
  ['several currencies', ACME, CONTRACTORS],
  ['one currency', GAMMA, GAMMA_CLIENT_FUNDS],
]) {
  test(`the statement dialog keeps its frame from skeleton to form, with ${holding}`, async ({ page }) => {
    // Arrange: the dialog held in its skeleton.
    await page.goto(`/entities/${entity}/accounts/${account}?state=loading`)
    await openStatement(page)
    const loading = await boxOf(statementDialog(page))

    // Act
    await page.goto(`/entities/${entity}/accounts/${account}`)
    await openStatement(page)

    // Assert
    await statementDialog(page).getByRole('combobox', { name: 'Month' }).waitFor()
    expect(await boxOf(statementDialog(page))).toEqual(loading)
  })
}

test('a double click on Download saves one file: the dialog takes a moment to fade out', async ({ page }) => {
  // Arrange
  const files: string[] = []
  page.on('download', (download) => files.push(download.suggestedFilename()))
  await page.goto(`/entities/${ACME}/accounts/${CONTRACTORS}`)
  await openStatement(page)
  await statementDialog(page).getByRole('radio', { name: /^CSV/ }).click()

  // Act
  await statementDialog(page).getByRole('button', { name: 'Download' }).dblclick()

  // Assert
  await expect(statementDialog(page)).toBeHidden()
  expect(files).toHaveLength(1)
})
