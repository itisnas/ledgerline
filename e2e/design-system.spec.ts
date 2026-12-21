import { expect, test } from '@playwright/test'

declare global {
  interface Window {
    __cls: number
  }
}

const PAPER = { light: 'rgb(250, 249, 246)', dark: 'rgb(15, 17, 19)' }

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: theme and direction are set before any app code runs`, async ({ page }) => {
    await page.addInitScript(
      ([t]) => {
        localStorage.setItem('ledgerline-theme', t)
        localStorage.setItem('ledgerline-dir', 'rtl')
      },
      [theme],
    )
    // Block every script file: only the inline script in index.html can set the theme.
    await page.route(/\.(js|tsx?)(\?.*)?$/, (route) => route.abort())
    await page.goto('/design-system')
    const html = page.locator('html')
    await expect(html).toHaveAttribute('dir', 'rtl')
    await expect(html).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark)/)
    expect(await html.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(PAPER[theme])
  })

  test(`${theme}: reloading /design-system shifts nothing`, async ({ page }) => {
    await page.addInitScript(
      ([t]) => {
        localStorage.setItem('ledgerline-theme', t)
        ;window.__cls = 0
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) window.__cls += (e as PerformanceEntry & { value: number }).value
        }).observe({ type: 'layout-shift', buffered: true })
      },
      [theme],
    )
    await page.goto('/design-system')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Design system' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    // Every streaming panel has arrived; only the two forced-loading gallery panels stay loading.
    await expect(page.locator('[data-panel][data-state="loading"]')).toHaveCount(2, { timeout: 5000 })
    await page.waitForTimeout(200) // past the 120ms fade
    expect(await page.evaluate(() => window.__cls)).toBe(0)
  })
}
