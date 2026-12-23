import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function openDemoControls(page: Page) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  return page.getByRole('dialog', { name: 'Demo controls' })
}

test('the role in this entity is stored and survives a refresh', async ({ page }) => {
  // Arrange
  await page.goto('/e/acme/payments')
  const sheet = await openDemoControls(page)
  const roles = sheet.getByRole('group', { name: 'Role in Acme Corp' })
  await expect(roles.getByRole('button', { name: 'Administrator', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // Act
  await roles.getByRole('button', { name: 'Viewer', exact: true }).click()
  await expect(roles.getByRole('button', { name: 'Viewer', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()

  // Assert
  const again = (await openDemoControls(page)).getByRole('group', { name: 'Role in Acme Corp' })
  await expect(again.getByRole('button', { name: 'Viewer', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('Reset demo data asks first, then restores Healthy and returns to the global dashboard', async ({ page }) => {
  // Arrange
  await page.goto('/e/acme/payments')
  const sheet = await openDemoControls(page)
  await sheet.getByRole('button', { name: 'Down' }).click()
  await expect(page.getByRole('status', { name: 'Connection' })).toContainText('We can’t reach Ledgerline right now')

  // Act
  await sheet.getByRole('button', { name: 'Reset demo data' }).click()
  await sheet.getByRole('group', { name: 'Reset all demo data?' }).getByRole('button', { name: 'Reset' }).click()

  // Assert
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('status', { name: 'Connection' })).toHaveText('')
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('All systems normal')
})
