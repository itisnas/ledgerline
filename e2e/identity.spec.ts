import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

/** Picks a setting in Demo controls, as the presenter does, then closes the sheet. */
async function demoSetting(page: Page, name: string) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  await page.getByRole('dialog', { name: 'Demo controls' }).getByRole('button', { name, exact: true }).click()
  await page.keyboard.press('Escape')
}

/** Picks a file in the browser's file chooser, as Andrew does after clicking "Choose a file". */
async function chooseFile(page: Page, name: string) {
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Choose a file' }).click()
  await (await chooser).setFiles({ name, mimeType: 'image/jpeg', buffer: Buffer.from('a photo of a licence') })
}

test('Andrew uploads the back of his licence, takes his selfie and submits: his identity is verified moments later', async ({
  page,
}) => {
  // Arrange
  await page.goto('/onboarding/mu/verify-identity')
  await demoSetting(page, 'Fast (5×)')

  // Act
  await chooseFile(page, 'licence-back.jpg')
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit identity check' }).click()

  // Assert
  await expect(page.getByRole('heading', { name: 'Identity submitted' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Identity verified' })).toBeVisible({ timeout: 10_000 })
})

test('with ID checks set to fail, his check says why, and he can submit it again', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/verify-identity')
  await demoSetting(page, 'Fast (5×)')
  await demoSetting(page, 'Fail')
  await chooseFile(page, 'licence-back.jpg')
  await page.getByRole('button', { name: 'Capture' }).click()

  // Act
  await page.getByRole('button', { name: 'Submit identity check' }).click()

  // Assert
  await expect(page.getByRole('alert')).toContainText('Photo didn’t match the ID', { timeout: 10_000 })
  await expect(page.getByRole('button', { name: 'Submit identity check' })).toBeEnabled()
})

test('what Andrew uploaded is kept: after Save and exit, it is there when he comes back', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/verify-identity')
  await chooseFile(page, 'licence-back.jpg')

  // Act
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('heading', { level: 1, name: 'Mu Trading' }).waitFor()
  await page.goto('/onboarding/mu/verify-identity')

  // Assert
  await expect(page.getByText('licence-back.jpg')).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Verify your identity page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu/verify-identity')
      await page.getByRole('heading', { level: 1, name: 'Verify your identity' }).waitFor()

      // Act
      await page.reload()
      await page.getByRole('button', { name: 'Capture' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
