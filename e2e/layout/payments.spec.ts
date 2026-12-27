import { expect, test } from '@playwright/test'
import { drawnRows, expectRowsAligned } from '../support/layout.ts'
import { ACME } from '@/server/seeds/entity-ids'

// Tall enough to show the whole panel, so neither screenshot has the top bar over it.
test.use({ viewport: { width: 1280, height: 1500 } })

test('each skeleton row of the payments is drawn where its payment is, in a panel of the same size', async ({
  page,
}) => {
  // Arrange: the panel held in its skeleton.
  const payments = page.getByRole('region', { name: 'All payments', exact: true })
  await page.goto(`/entities/${ACME}/payments?state=loading`)
  await expect(payments).toHaveAttribute('aria-busy', 'true')
  const loading = await payments.boundingBox()
  const skeleton = await payments.screenshot({ animations: 'disabled' })

  // Act
  await page.goto(`/entities/${ACME}/payments`)
  await expect(payments).toHaveAttribute('aria-busy', 'false')

  // Assert
  expect(await payments.boundingBox()).toEqual(loading)
  const content = await payments.screenshot({ animations: 'disabled' })
  const [placeholders, lines] = await drawnRows(page, skeleton, content)
  expectRowsAligned('Payments', placeholders, lines)
})
