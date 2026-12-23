import { expect, test } from '@playwright/test'
import { drawnRows, expectRowsAligned, layoutShift, trackLayoutShift } from '../support/layout.ts'

const STREAMING = ['Arrives at 150ms', 'Arrives at 600ms', 'Arrives at 1,100ms']

test('reloading /design-system shifts nothing', async ({ page }) => {
  // Arrange
  await trackLayoutShift(page)
  await page.goto('/design-system')

  // Act
  await page.reload()

  // Assert
  for (const name of STREAMING) await expect(page.getByRole('region', { name })).toHaveAttribute('aria-busy', 'false')
  await page.waitForTimeout(200) // past the 120ms fade
  expect(await layoutShift(page)).toBe(0)
})

for (const name of ['Stat card', 'Recent payments']) {
  test(`the gallery's ${name} skeleton draws its rows where its content does`, async ({ page }) => {
    // Arrange: the gallery shows the panel held in its skeleton beside the same panel loaded.
    const skeleton = page.getByRole('region', { name: `${name}, loading` })
    const content = page.getByRole('region', { name: `${name}, loaded` })

    // Act
    await page.goto('/design-system')

    // Assert
    await expect(skeleton).toHaveAttribute('aria-busy', 'true')
    await expect(content).toHaveAttribute('aria-busy', 'false')
    const [placeholders, lines] = await drawnRows(
      page,
      await skeleton.screenshot({ animations: 'disabled' }),
      await content.screenshot({ animations: 'disabled' }),
    )
    expectRowsAligned(name, placeholders, lines)
  })
}
