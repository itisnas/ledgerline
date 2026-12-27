import { expect, test, type Page } from '@playwright/test'
import { drawnRows, expectNoLayoutShift, expectRowsAligned, trackLayoutShift } from '../support/layout.ts'
import { enterCode, signUpAsSam, SIGNED_OUT } from '../support/steps.ts'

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

for (const width of [1280, 1024]) {
  test(`every entity’s name shows in the table at ${width}px`, async ({ page }) => {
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

// A slow run can load the panels before the page's load event, so it never sees a skeleton: the loading frames come
// from the page held in its skeleton instead.
test('every panel keeps its frame from skeleton to content, and nothing shifts', async ({ page }) => {
  // Arrange: every panel held in its skeleton.
  await page.goto('/?state=loading')
  for (const name of PANELS) await expect(panel(page, name)).toHaveAttribute('aria-busy', 'true')
  const loading = await frames(page)
  await trackLayoutShift(page)

  // Act
  await page.goto('/')

  // Assert
  for (const name of PANELS) await expect(panel(page, name)).toHaveAttribute('aria-busy', 'false')
  expect(await frames(page)).toEqual(loading)
  await expectNoLayoutShift(page)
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
  await expect(table.getByRole('row')).toHaveCount(16)
  const columns = async () =>
    Promise.all((await table.getByRole('columnheader').all()).map((column) => column.boundingBox()))
  const before = await columns()

  // Act
  await page.getByRole('button', { name: /^Applications in progress/ }).click()

  // Assert
  await expect(table.getByRole('row')).toHaveCount(4) // the header and 3 applications
  expect(await columns()).toEqual(before)
  await expectNoLayoutShift(page)
})

test('at 200% zoom, a dialog taller than the window scrolls to its last button', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 640, height: 400 })
  await page.goto('/')
  await page.getByRole('button', { name: 'New sub-account' }).click()
  const dialog = page.getByRole('dialog', { name: 'Request a sub-account' })
  await expect(dialog.getByRole('heading', { name: 'Request a sub-account' })).toBeInViewport({ ratio: 1 })

  // Act
  await dialog.getByRole('button', { name: 'Send request' }).scrollIntoViewIfNeeded()

  // Assert
  await expect(dialog.getByRole('button', { name: 'Send request' })).toBeInViewport({ ratio: 1 })
})

test.describe('Sam’s first-time dashboard', () => {
  test.use({ storageState: SIGNED_OUT })

  const application = (page: Page) => page.getByRole('region', { name: 'Your application', exact: true })

  test('its application keeps its frame from skeleton to content, each row where its content’s is', async ({
    page,
  }) => {
    // Arrange: signed up, then held in its skeleton.
    await signUpAsSam(page)
    await enterCode(page, 'Email code')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Ledgerline, Sam.')
    await page.goto('/?view=new-user&state=loading')
    await expect(application(page)).toHaveAttribute('aria-busy', 'true')
    const frame = await application(page).boundingBox()
    const skeleton = await application(page).screenshot({ animations: 'disabled' })
    await trackLayoutShift(page)

    // Act
    await page.goto('/?view=new-user')

    // Assert
    await expect(application(page)).toHaveAttribute('aria-busy', 'false')
    expect(await application(page).boundingBox()).toEqual(frame)
    const content = await application(page).screenshot({ animations: 'disabled' })
    const [placeholders, lines] = await drawnRows(page, skeleton, content)
    expectRowsAligned('Your application', placeholders, lines)
    await expectNoLayoutShift(page)
  })
})
