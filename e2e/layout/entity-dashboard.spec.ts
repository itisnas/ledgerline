import { expect, test, type Page } from '@playwright/test'
import { drawnRows, expectRowsAligned } from '../support/layout.ts'
import { ACME } from '@/server/seeds/entity-ids'

const PANELS = ['Recent payments', 'Recent trades']
const REGIONS = ['Your accounts', ...PANELS]

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const frames = (page: Page) => Promise.all(REGIONS.map((name) => region(page, name).boundingBox()))

/** The page itself, not the loading view drawn before it, which has busy panels of its own. */
const thePage = (page: Page) => page.getByRole('heading', { level: 1, name: 'Acme Corp' }).waitFor()

async function screenshotRegions(page: Page, busy: 'true' | 'false') {
  await thePage(page)
  for (const name of PANELS) await expect(region(page, name)).toHaveAttribute('aria-busy', busy)
  if (busy === 'false') await page.getByRole('article', { name: 'Clients' }).waitFor()

  // Frozen animations end the fade-in, so content is shown at full strength.
  return Promise.all(REGIONS.map((name) => region(page, name).screenshot({ animations: 'disabled' })))
}

// Its panels' requests start in the loader, so on a fast run a panel may never show its skeleton: the loading frames
// come from the page held in its skeleton instead. That nothing shifts as it loads is checked in no-shift.spec.ts.
test('the accounts and every recent card keep their frames from skeleton to content', async ({ page }) => {
  // Arrange: every panel held in its skeleton.
  await page.goto(`/entities/${ACME}?state=loading`)
  await thePage(page)
  for (const name of PANELS) await expect(region(page, name)).toHaveAttribute('aria-busy', 'true')
  const loading = await frames(page)

  // Act
  await page.goto(`/entities/${ACME}`)

  // Assert
  for (const name of PANELS) await expect(region(page, name)).toHaveAttribute('aria-busy', 'false')
  await page.getByRole('article', { name: 'Clients' }).waitFor()
  expect(await frames(page)).toEqual(loading)
})

test('each row of every skeleton on the entity dashboard is drawn where its content’s row is', async ({ page }) => {
  // Arrange: every panel held in its skeleton.
  await page.goto(`/entities/${ACME}?state=loading`)
  const skeletons = await screenshotRegions(page, 'true')

  // Act
  await page.goto(`/entities/${ACME}`)
  const contents = await screenshotRegions(page, 'false')

  // Assert
  for (const [i, name] of REGIONS.entries()) {
    const [placeholders, lines] = await drawnRows(page, skeletons[i], contents[i])
    expectRowsAligned(name, placeholders, lines)
  }
})
