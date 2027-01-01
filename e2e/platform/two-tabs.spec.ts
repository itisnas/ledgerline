import { expect, test } from '@playwright/test'
import { MU } from '@/server/seeds/entity-ids'

test('a section open in two tabs: the older tab is told, and loads the newer answers', async ({ context, page }) => {
  // Arrange
  const entityType = `/onboarding/${MU}/entity-type`
  const otherTab = await context.newPage()
  await page.goto(entityType)
  await otherTab.goto(entityType)
  await otherTab.getByRole('radio', { name: /^Sole trader/ }).click()
  await expect(otherTab.getByRole('status').filter({ hasText: /^Last saved \d\d:\d\d$/ })).toBeVisible()
  await page.getByRole('radio', { name: /^LLP or partnership/ }).click()

  // Act
  await page.getByRole('button', { name: 'Load latest' }).click()

  // Assert
  await expect(page.getByRole('radio', { name: /^Sole trader/ })).toBeChecked()
})
