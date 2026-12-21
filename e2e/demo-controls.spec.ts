import { expect, test, type Page } from '@playwright/test'

const WIDTH = 1440

/**
 * html has `scrollbar-gutter: stable`. On Linux and Windows Chromium that reserves a 15px scrollbar strip
 * on the right, even in RTL (macOS overlays its scrollbar, so there it's 0).
 */
const SCROLLBAR_GUTTER = 15

/** The sidebar's end edge is the window's right edge, or the scrollbar strip beside it. */
function expectAgainstRightEdge(box: { x: number; width: number }) {
  const gap = WIDTH - (box.x + box.width)
  expect(gap).toBeGreaterThanOrEqual(0)
  expect(gap).toBeLessThanOrEqual(SCROLLBAR_GUTTER)
}

async function openDemoControls(page: Page) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  return page.getByRole('dialog', { name: 'Demo controls' })
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: WIDTH, height: 900 })
})

test('RTL from Demo controls mirrors the shell, and survives a refresh', async ({ page }) => {
  // Arrange
  await page.goto('/e/acme/payments')
  const sheet = await openDemoControls(page)

  // Act
  await sheet.getByRole('button', { name: 'RTL' }).click()
  await page.keyboard.press('Escape')
  await page.reload()

  // Assert
  const html = page.locator('html')
  await expect(html).toHaveAttribute('dir', 'rtl')
  await expect(html).toHaveAttribute('lang', 'ar')
  // The sidebar sits on the right, with the content to its left.
  const nav = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!
  expectAgainstRightEdge(nav)
  const main = (await page.getByRole('main').boundingBox())!
  expect(main.x + main.width).toBeLessThanOrEqual(nav.x)
  // Sheets open from the left edge, once they have slid in.
  const reopened = await openDemoControls(page)
  await expect.poll(async () => (await reopened.boundingBox())!.x).toBe(0)
})

test('the role in this entity is stored and survives a refresh', async ({ page }) => {
  // Arrange
  await page.goto('/e/acme/payments')
  const sheet = await openDemoControls(page)
  const roles = sheet.getByRole('group', { name: 'Role in Acme Corp' })
  await expect(roles.getByRole('button', { name: 'Administrator', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Act
  await roles.getByRole('button', { name: 'Viewer', exact: true }).click()
  await expect(roles.getByRole('button', { name: 'Viewer', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()

  // Assert
  const again = (await openDemoControls(page)).getByRole('group', { name: 'Role in Acme Corp' })
  await expect(again.getByRole('button', { name: 'Viewer', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('Reset demo data asks first, then restores Healthy and returns to the global dashboard', async ({ page }) => {
  // Arrange
  await page.goto('/e/acme/payments')
  const sheet = await openDemoControls(page)
  await sheet.getByRole('button', { name: 'Down' }).click()
  await expect(page.locator('[data-status-banner=danger]')).toBeVisible()

  // Act
  await sheet.getByRole('button', { name: 'Reset demo data' }).click()
  await sheet.getByRole('group', { name: 'Reset all demo data?' }).getByRole('button', { name: 'Reset' }).click()

  // Assert
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('[data-status-banner]')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('All systems normal')
})

// Theme switching has its own end-to-end test in shell.spec.ts; Settings' theme buttons are covered in settings.test.tsx.
test('Settings › Preferences: Right to left moves the sidebar to the right', async ({ page }) => {
  // Arrange
  await page.goto('/settings')

  // Act
  await page.getByRole('button', { name: 'Right to left' }).click()

  // Assert
  await expect(page.getByRole('button', { name: 'Right to left' })).toHaveAttribute('aria-pressed', 'true')
  const nav = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!
  expectAgainstRightEdge(nav)
})
