import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

async function openConsole(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to Compliance console' }).click()
  await expect(page).toHaveURL(/\/compliance$/)
}

test('the Unassigned card opens the queue on the cases nobody has claimed', async ({ page }) => {
  // Arrange
  await openConsole(page)

  // Act
  await page.getByRole('link', { name: /^Unassigned/ }).click()

  // Assert
  await expect(page).toHaveURL(/\/compliance\/applications\?tab=unassigned$/)
  await expect(page.getByRole('tab', { name: /Unassigned/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('table', { name: 'Unassigned' }).getByRole('row', { name: /Sigma Remit/ })).toBeVisible()
  await expect(
    page.getByRole('table', { name: 'Unassigned' }).getByRole('row', { name: /Omicron Freight/ }),
  ).toBeVisible()
})

test('a filtered view lives in the address, so a reload keeps it', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.getByRole('link', { name: 'Open the queue' }).click()
  await page.getByRole('tab', { name: /Decided/ }).click()
  await page.getByRole('group', { name: 'Filters' }).getByRole('button', { name: 'Risk' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'High' }).click()
  await page.keyboard.press('Escape')

  // Act
  await page.reload()

  // Assert
  await expect(page).toHaveURL(/tab=decided/)
  await expect(page.getByRole('status').filter({ hasText: 'applications' })).toHaveText('3 applications')
  await expect(page.getByRole('table', { name: 'Decided' }).getByRole('row', { name: /Nu Ventures/ })).toBeVisible()
})

test('claiming a case moves it from Unassigned to My reviews', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.getByRole('link', { name: /^Unassigned/ }).click()
  const omicron = page.getByRole('table', { name: 'Unassigned' }).getByRole('row', { name: /Omicron Freight/ })

  // Act
  await omicron.getByRole('button', { name: 'Claim' }).click()

  // Assert
  await expect(omicron).toBeHidden()
  await page.getByRole('tab', { name: /My reviews/ }).click()
  await expect(
    page.getByRole('table', { name: 'My reviews' }).getByRole('row', { name: /Omicron Freight/ }),
  ).toBeVisible()
})

test('a lead assigns a case to an analyst from its More actions menu', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.getByRole('link', { name: /^Unassigned/ }).click()
  const sigma = page.getByRole('table', { name: 'Unassigned' }).getByRole('row', { name: /Sigma Remit/ })
  await sigma.getByRole('button', { name: 'More actions for Sigma Remit' }).click()

  // Act
  await page.getByRole('menuitem', { name: /Owen Price/ }).click()

  // Assert
  await expect(sigma).toBeHidden()
  await page.getByRole('tab', { name: /All in review/ }).click()
  await expect(
    page.getByRole('table', { name: 'All in review' }).getByRole('row', { name: /Sigma Remit.*Owen Price/ }),
  ).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} system theme`, () => {
    test.use({ colorScheme: theme })

    test('the queue does not shift as it loads', async ({ page }) => {
      // Arrange
      await openConsole(page)
      await page.goto('/compliance/applications')
      await trackLayoutShift(page)

      // Act
      await page.reload()
      await page.getByRole('table', { name: 'All in review' }).waitFor()

      // Assert
      await page.waitForTimeout(500)
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
