import { expect, test } from '@playwright/test'
import { colourAt, PAPER } from '../support/layout.ts'
import { ACME } from '@/server/seeds/entity-ids'

const THEMES: ('light' | 'dark')[] = ['light', 'dark']

for (const theme of THEMES) {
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
  })
}

test.describe('light system theme', () => {
  test.use({ colorScheme: 'light' })

  test('the theme toggle switches to dark, and it stays dark after a reload', async ({ page }) => {
    // Arrange
    await page.goto(`/entities/${ACME}`)
    // A point of bare page under the content.
    const paper = () => colourAt(page, 1255, 695)
    expect(await paper()).toBe(PAPER.light)

    // Act
    await page.getByRole('button', { name: 'Switch to dark theme' }).click()
    await page.reload()

    // Assert
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
    expect(await paper()).toBe(PAPER.dark)
  })
})
