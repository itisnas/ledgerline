import { expect, test, type Page } from '@playwright/test'
import { drawnRows, expectNoLayoutShift, expectRowsAligned, trackLayoutShift } from '../support/layout.ts'

const PANELS = ['Recent payments', 'Recent trades']
const REGIONS = ['Your accounts', ...PANELS]

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const frames = (page: Page) => Promise.all(REGIONS.map((name) => region(page, name).boundingBox()))

async function screenshotRegions(page: Page, busy: 'true' | 'false') {
  for (const name of PANELS) await expect(region(page, name)).toHaveAttribute('aria-busy', busy)
  if (busy === 'false') await page.getByRole('article', { name: 'Clients' }).waitFor()

  // Frozen animations end the fade-in, so content is shown at full strength.
  return Promise.all(REGIONS.map((name) => region(page, name).screenshot({ animations: 'disabled' })))
}

test('the accounts and every recent card keep their frames from skeleton to content, and nothing shifts', async ({
  page,
}) => {
  // Arrange
  await trackLayoutShift(page)

  // Act
  await page.goto('/e/acme')

  // Assert: a skeleton, once shown, stays at least 300ms, long enough to measure.
  for (const name of PANELS) await expect(region(page, name)).toHaveAttribute('aria-busy', 'true')
  const loading = await frames(page)
  for (const name of PANELS) await expect(region(page, name)).toHaveAttribute('aria-busy', 'false')
  await page.getByRole('article', { name: 'Clients' }).waitFor()
  expect(await frames(page)).toEqual(loading)
  await expectNoLayoutShift(page)
})

test('each row of every skeleton on the entity dashboard is drawn where its content’s row is', async ({ page }) => {
  // Arrange: every panel held in its skeleton.
  await page.goto('/e/acme?state=loading')
  const skeletons = await screenshotRegions(page, 'true')

  // Act
  await page.goto('/e/acme')
  const contents = await screenshotRegions(page, 'false')

  // Assert
  for (const [i, name] of REGIONS.entries()) {
    const [placeholders, lines] = await drawnRows(page, skeletons[i], contents[i])
    expectRowsAligned(name, placeholders, lines)
  }
})
