import { expect, test } from '@playwright/test'
import { drawnRows, expectRowsAligned } from '../support/layout.ts'
import { ACME } from '@/server/seeds/entity-ids'

// Tall enough to show the whole panel, so neither screenshot has the top bar over it.
test.use({ viewport: { width: 1280, height: 1100 } })

test('each skeleton row of the ledger is drawn where its line is, in a panel of the same size', async ({ page }) => {
  // Arrange: the panel held in its skeleton.
  const ledger = page.getByRole('region', { name: 'Transactions', exact: true })
  await page.goto(`/entities/${ACME}/transactions?state=loading`)
  await expect(ledger).toHaveAttribute('aria-busy', 'true')
  const loading = await ledger.boundingBox()
  const skeleton = await ledger.screenshot({ animations: 'disabled' })

  // Act
  await page.goto(`/entities/${ACME}/transactions`)
  await expect(ledger).toHaveAttribute('aria-busy', 'false')

  // Assert
  expect(await ledger.boundingBox()).toEqual(loading)
  const content = await ledger.screenshot({ animations: 'disabled' })
  const [placeholders, lines] = await drawnRows(page, skeleton, content)
  expectRowsAligned('Transactions', placeholders, lines)
})
