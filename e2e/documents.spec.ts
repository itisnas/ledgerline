import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

const row = (page: Page, name: string) => page.getByRole('listitem', { name })

/** Chooses a file with a row's Upload control, named for its document, e.g. "Upload ownership chart". */
async function uploadTo(page: Page, control: string, name: string) {
  await page
    .getByLabel(control)
    .setInputFiles({ name, mimeType: 'application/pdf', buffer: Buffer.from('a scanned document') })
}

test('Andrew uploads Mu Trading’s four documents and the section is complete', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/documents')

  // Act
  await uploadTo(page, 'Upload certificate of incorporation', 'certificate-of-incorporation.pdf')
  await uploadTo(page, 'Upload proof of address', 'utility-bill-nov-2026.pdf')
  await uploadTo(page, 'Upload ownership chart', 'ownership-chart.pdf')
  await uploadTo(page, 'Upload business bank statement', 'bank-statement.pdf')
  await expect(page.getByText('Uploaded', { exact: true })).toHaveCount(4)
  await page.getByRole('button', { name: 'Save and exit' }).click()

  // Assert
  const documents = page.getByRole('article', { name: 'Documents' })
  await expect(documents.getByText('Complete')).toBeVisible()
  await expect(documents.getByRole('link', { name: 'Review Documents' })).toBeVisible()
})

test('a removed document stays removed after Save and exit', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/lambda/documents')

  // Act
  await page.getByRole('button', { name: 'Remove fca-licence.pdf' }).click()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('heading', { level: 1, name: 'Lambda Pay' }).waitFor()
  await page.goto('/onboarding/lambda/documents')

  // Assert
  await expect(row(page, 'Regulatory licence').getByLabel('Upload regulatory licence')).toBeAttached()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Documents page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu/documents')
      await page.getByRole('heading', { level: 1, name: 'Documents' }).waitFor()

      // Act
      await page.reload()
      await row(page, 'Ownership chart').waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
