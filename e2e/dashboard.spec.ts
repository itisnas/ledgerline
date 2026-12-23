import { expect, test, type Page } from '@playwright/test'
import { drawnRows, expectRowsAligned, layoutShift, trackLayoutShift } from './support.ts'

const PANELS = [
  'Live entities',
  'Applications in progress',
  'In compliance review',
  'Action required',
  'Your entities',
  'Recent activity',
]

const panel = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const frames = (page: Page) => Promise.all(PANELS.map((name) => panel(page, name).boundingBox()))

async function screenshotPanels(page: Page, busy: 'true' | 'false') {
  for (const name of PANELS) await expect(panel(page, name)).toHaveAttribute('aria-busy', busy)
  // Frozen animations end the fade-in, so content is shown at full strength.
  return Promise.all(PANELS.map((name) => panel(page, name).screenshot({ animations: 'disabled' })))
}

test('clicking a live entity opens its dashboard', async ({ page }) => {
  // Arrange
  await page.goto('/')

  // Act
  await page
    .getByRole('row', { name: /Beta Industries/ })
    .getByText('Active')
    .click()

  // Assert
  await expect(page).toHaveURL(/\/e\/beta$/)
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('Beta Industries')
})

for (const width of [1280, 1024]) {
  test(`every entity's name shows in the table at ${width}px`, async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width, height: 800 })

    // Act
    await page.goto('/')

    // Assert
    const table = page.getByRole('table', { name: 'Your entities' })
    for (const name of ['Acme Corp', 'Epsilon Systems', 'Mu Trading', 'Iota Investments']) {
      await expect(table.getByRole('link', { name })).toBeVisible()
    }
  })
}

test('an application has no banking pages yet: /e/mu is not found', async ({ page }) => {
  // Act
  await page.goto('/e/mu')

  // Assert
  await expect(page.getByText('We can’t find that page')).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} system theme`, () => {
    test.use({ colorScheme: theme })

    test('every panel keeps its frame from skeleton to content, and nothing shifts', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)

      // Act
      await page.goto('/')

      // Assert: a skeleton, once shown, stays at least 300ms, long enough to measure.
      for (const name of PANELS) await expect(panel(page, name)).toHaveAttribute('aria-busy', 'true')
      const loading = await frames(page)
      for (const name of PANELS) await expect(panel(page, name)).toHaveAttribute('aria-busy', 'false')
      expect(await frames(page)).toEqual(loading)
      await page.waitForTimeout(500) // past any late layout work
      expect(await layoutShift(page)).toBe(0)
    })

    test('each row of every skeleton is drawn where its content’s row is', async ({ page }) => {
      // Arrange: every panel held in its skeleton.
      await page.goto('/?state=loading')
      const skeletons = await screenshotPanels(page, 'true')

      // Act
      await page.goto('/')
      const contents = await screenshotPanels(page, 'false')

      // Assert
      for (const [i, name] of PANELS.entries()) {
        const [placeholders, lines] = await drawnRows(page, skeletons[i], contents[i])
        expectRowsAligned(name, placeholders, lines)
      }
    })

    test('filtering the entities table keeps every column where it was, and shifts nothing', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/')
      const table = page.getByRole('table', { name: 'Your entities' })
      await expect(table.getByRole('row')).toHaveCount(14)
      const columns = async () =>
        Promise.all((await table.getByRole('columnheader').all()).map((column) => column.boundingBox()))
      const before = await columns()

      // Act
      await page.getByRole('button', { name: /^Applications in progress/ }).click()

      // Assert
      await expect(table.getByRole('row')).toHaveCount(4) // the header and 3 applications
      expect(await columns()).toEqual(before)
      await page.waitForTimeout(500) // past any late layout work
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
