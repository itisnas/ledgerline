import type { Locator } from '@playwright/test'
import { expect, test } from './signed-in.ts'

declare global {
  interface Window {
    __cls: number
  }
}

/** The frame's height and each table row's box, relative to the frame. */
async function rowBoxes(panel: Locator) {
  return panel.evaluate((frame) => {
    const top = frame.getBoundingClientRect().top
    const rows = [...frame.querySelectorAll('tr')].map((tr) => {
      const r = tr.getBoundingClientRect()
      return { y: r.top - top, height: r.height, width: r.width }
    })
    return { height: frame.getBoundingClientRect().height, rows }
  })
}

test('clicking a live entity opens its dashboard', async ({ page }) => {
  // Arrange
  await page.goto('/')

  // Act
  await page.getByRole('row', { name: /Beta Industries/ }).getByText('Active').click()

  // Assert
  await expect(page).toHaveURL(/\/e\/beta$/)
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('Beta Industries')
})

test('an application has no banking pages yet: /e/mu is not found', async ({ page }) => {
  // Act
  await page.goto('/e/mu')

  // Assert
  await expect(page.getByText('We can’t find that page')).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: the entities skeleton matches the table row for row, and nothing shifts`, async ({ page }) => {
    // Arrange
    await page.addInitScript((t) => {
      localStorage.setItem('ledgerline-theme', t)
      window.__cls = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__cls += (e as PerformanceEntry & { value: number }).value
      }).observe({ type: 'layout-shift', buffered: true })
    }, theme)
    const panel = page.getByRole('region', { name: 'Your entities' })

    // Act
    await page.goto('/')

    // Assert: a skeleton, once shown, stays at least 300ms, long enough to measure.
    await expect(panel).toHaveAttribute('data-state', 'loading')
    const loading = await rowBoxes(panel)
    await expect(panel).toHaveAttribute('data-state', 'ready')
    expect(await rowBoxes(panel)).toEqual(loading)
    await page.waitForTimeout(500) // past any late layout work
    expect(await page.evaluate(() => window.__cls)).toBe(0)
  })
}
