import { expect, test, type Page } from '@playwright/test'
import { boxOf } from '../support/layout.ts'
import { ACME } from '@/server/seeds/entity-ids'

/** Acme's last payee's row, below the headings and eleven others, or the placeholder in its place. */
const lastPayee = (page: Page) =>
  page.getByRole('table', { name: 'Payees', includeHidden: true }).getByRole('row', { includeHidden: true }).nth(12)

// The page replaces its loading view whole, which the browser doesn't count as a shift.
test('each payee is where the page’s loading view drew its placeholder', async ({ page }) => {
  // Arrange: measured from the first paint, as by the page's load event the payees may be there.
  await page.goto(`/entities/${ACME}/payees`, { waitUntil: 'commit' })
  const placeholder = await boxOf(lastPayee(page))

  // Act
  await expect(page.getByRole('region', { name: 'Payees', exact: true })).toHaveAttribute('aria-busy', 'false')

  // Assert: to the pixel, give or take the rounding of a border.
  const payee = await boxOf(lastPayee(page))
  expect(payee.x).toBe(placeholder.x)
  expect(payee.width).toBe(placeholder.width)
  expect(Math.abs(payee.y - placeholder.y)).toBeLessThanOrEqual(1)
})
