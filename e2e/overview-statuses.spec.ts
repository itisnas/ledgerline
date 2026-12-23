import { expect, test } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

test('Andrew answers compliance’s two requests for Lambda Pay and resubmits: it is back in review', async ({
  page,
}) => {
  // Arrange
  await page.goto('/onboarding/lambda')
  const requests = page.getByRole('region', { name: 'Requests from compliance' })
  await requests.getByRole('link', { name: 'Go to Documents' }).click()
  await page.getByRole('button', { name: 'Remove utility-bill.pdf' }).click()
  await page
    .getByLabel('Upload proof of address')
    .setInputFiles({ name: 'new-utility-bill.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a scan') })
  await expect(page.getByRole('button', { name: 'Remove new-utility-bill.pdf' })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await requests.getByRole('link', { name: 'Go to People' }).click()
  await page.getByRole('button', { name: 'More for Daniel Osei' }).click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  await page.getByRole('dialog', { name: 'Edit Daniel Osei' }).getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('link', { name: 'Back to application overview' }).click()

  // Act
  await page.getByRole('button', { name: 'Resubmit application' }).click()
  await page
    .getByRole('alertdialog', { name: 'Resubmit Lambda Pay’s application?' })
    .getByRole('button', { name: 'Resubmit application' })
    .click()

  // Assert
  await expect(page.getByText(/^We’re reviewing your application\./)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Requests from compliance' })).toHaveCount(0)
})

const OVERVIEWS = [
  { id: 'kappa', name: 'Kappa Logistics' },
  { id: 'lambda', name: 'Lambda Pay' },
  { id: 'nu', name: 'Nu Ventures' },
]

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    for (const { id, name } of OVERVIEWS) {
      test(`${name}’s overview does not shift as it loads`, async ({ page }) => {
        // Arrange
        await trackLayoutShift(page)
        await page.goto(`/onboarding/${id}`)
        await page.getByRole('heading', { level: 1, name }).waitFor()

        // Act
        await page.reload()
        await page.getByRole('region', { name: 'What happens next' }).waitFor()

        // Assert
        expect(await layoutShift(page)).toBe(0)
      })
    }
  })
}
