import { expect, test } from '@playwright/test'
import { colourAt, drawnRows, expectRowsAligned, layoutShift, PAPER, trackLayoutShift } from './support.ts'

const STREAMING = ['Arrives at 150ms', 'Arrives at 600ms', 'Arrives at 1,100ms']

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} system theme`, () => {
    test.use({ colorScheme: theme })

    test('the theme is painted before any app code runs', async ({ page }) => {
      // Arrange: block every script file, so only the inline script in index.html can set the theme.
      await page.route(/\.(js|tsx?)(\?.*)?$/, (route) => route.abort())

      // Act
      await page.goto('/design-system')

      // Assert
      expect(await colourAt(page, 10, 10)).toBe(PAPER[theme])
    })

    test('reloading /design-system shifts nothing', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/design-system')

      // Act
      await page.reload()

      // Assert
      for (const name of STREAMING)
        await expect(page.getByRole('region', { name })).toHaveAttribute('aria-busy', 'false')
      await page.waitForTimeout(200) // past the 120ms fade
      expect(await layoutShift(page)).toBe(0)
    })

    test('each gallery skeleton draws its rows where its content does', async ({ page }) => {
      // Arrange
      await page.goto('/design-system')

      // Act: each pair shows one panel held in its skeleton beside the same panel loaded.
      for (const name of ['Stat card', 'Recent payments']) {
        const skeleton = page.getByRole('region', { name: `${name}, loading` })
        const content = page.getByRole('region', { name: `${name}, loaded` })
        await expect(skeleton).toHaveAttribute('aria-busy', 'true')
        await expect(content).toHaveAttribute('aria-busy', 'false')
        const [placeholders, lines] = await drawnRows(
          page,
          await skeleton.screenshot({ animations: 'disabled' }),
          await content.screenshot({ animations: 'disabled' }),
        )

        // Assert
        expectRowsAligned(name, placeholders, lines)
      }
    })
  })
}
