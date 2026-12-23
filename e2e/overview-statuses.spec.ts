import { expect, test } from '@playwright/test'
import { answerLambdasRequests, layoutShift, resubmitLambda, trackLayoutShift } from './support.ts'

test('Andrew answers compliance’s two requests for Lambda Pay and resubmits: it is back in review', async ({
  page,
}) => {
  // Arrange
  await answerLambdasRequests(page)

  // Act
  await resubmitLambda(page)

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
