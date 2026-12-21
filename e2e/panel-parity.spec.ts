import { expect, test, type Locator } from '@playwright/test'

// Spec: render a panel's skeleton and its content in the same frame size and assert
// the frame and every row have identical boxes (0px tolerance).
async function boxes(panel: Locator) {
  const frame = (await panel.boundingBox())!
  const rows = await panel.locator('[data-row]').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y, width: r.width, height: r.height }
    }),
  )
  return {
    frame: { width: frame.width, height: frame.height },
    // Relative to the frame, so the two side-by-side copies compare.
    rows: rows.map((r) => ({ x: r.x - frame.x, y: r.y - frame.y, width: r.width, height: r.height })),
  }
}

for (const theme of ['light', 'dark'] as const) {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`${theme} ${dir}: skeletons match their content box for box`, async ({ page }) => {
      await page.addInitScript(
        ([t, d]) => {
          localStorage.setItem('ledgerline-theme', t)
          localStorage.setItem('ledgerline-dir', d)
        },
        [theme, dir],
      )
      await page.goto('/design-system')
      await page.evaluate(() => document.fonts.ready)
      const pairs = page.locator('[data-parity]')
      await expect(pairs).toHaveCount(2)
      for (const pair of await pairs.all()) {
        const [skeleton, content] = await pair.locator('[data-panel]').all()
        await expect(skeleton).toHaveAttribute('data-state', 'loading')
        await expect(content).toHaveAttribute('data-state', 'ready')
        const a = await boxes(skeleton)
        const b = await boxes(content)
        expect(a.rows.length).toBeGreaterThan(0)
        expect(a).toEqual(b)
      }
    })
  }
}
