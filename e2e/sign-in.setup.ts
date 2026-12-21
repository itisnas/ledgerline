import { expect, test as setup } from '@playwright/test'

setup('sign in as Andrew', async ({ page }) => {
  await page.goto('/sign-in')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByRole('textbox', { name: 'Verification code' }).click()
  await page.keyboard.type('123456')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Andrew.')
  await page.context().storageState({ path: 'e2e/.auth/andrew.json' })
})
