import { expect, test } from '@playwright/test'
import { colourAt } from '../support/layout.ts'
import { CONTRACTORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'

const WHITE = 'rgb(255, 255, 255)'

for (const theme of ['light', 'dark'] as const) {
  test(`a statement prints alone on white paper, in the ${theme} theme`, async ({ page }) => {
    // Arrange: the print dialog never opens, so the page stays as the printer is given it. The window is taller than
    // the paper, so what is under it shows, as the sheet's margins do.
    await page.setViewportSize({ width: 1280, height: 2400 })
    await page.addInitScript(() => {
      window.print = () => {}
    })
    await page.emulateMedia({ media: 'print', colorScheme: theme })
    await page.goto(`/entities/${ACME}/accounts/${CONTRACTORS}`)
    await page.getByRole('button', { name: 'Download statement' }).click()
    const dialog = page.getByRole('dialog', { name: 'Download statement' })

    // Act
    await dialog.getByRole('button', { name: 'Download' }).click()

    // Assert
    const paper = page.getByRole('article', { name: 'Statement' })
    await expect(paper.getByRole('table', { name: 'GBP · Pound sterling' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Contractors' })).toBeHidden()
    await expect(dialog).toBeHidden()
    expect(await colourAt(page, 1270, 2390)).toBe(WHITE)
    await expect(paper).toHaveCSS('color', 'rgb(21, 23, 28)')
  })
}
