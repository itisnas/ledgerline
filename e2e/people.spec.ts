import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

/** Picks a setting in Demo controls, as the presenter does, then closes the sheet. */
async function demoSetting(page: Page, name: string) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  await page.getByRole('dialog', { name: 'Demo controls' }).getByRole('button', { name, exact: true }).click()
  await page.keyboard.press('Escape')
}

const card = (page: Page, name: string) => page.getByRole('article', { name })

test('Andrew sends Ben his ID check link, and Ben is verified moments later', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/people')
  await demoSetting(page, 'Fast (5×)')
  const ben = card(page, 'Ben Adeyemi')

  // Act
  await ben.getByRole('button', { name: 'Send ID check link to Ben Adeyemi' }).click()

  // Assert
  await expect(ben.getByText('Link sent')).toBeVisible()
  await expect(ben.getByText('Verified')).toBeVisible({ timeout: 10_000 })
})

test('with ID checks set to fail, Amara’s new link ends Failed and says why', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/people')
  await demoSetting(page, 'Fast (5×)')
  await demoSetting(page, 'Fail')
  const amara = card(page, 'Amara Kowalski')

  // Act
  await amara.getByRole('button', { name: 'Resend to Amara Kowalski' }).click()

  // Assert
  await expect(amara.getByText('Photo didn’t match the ID')).toBeVisible({ timeout: 10_000 })
  await expect(amara.getByRole('button', { name: 'Send new link to Amara Kowalski' })).toBeVisible()
})

test('a director added in the drawer is still there after a refresh', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/people')
  await page.getByRole('button', { name: 'Add person' }).click()
  const drawer = page.getByRole('dialog', { name: 'Add person' })
  await drawer.getByRole('checkbox', { name: 'Director' }).check()
  await drawer.getByRole('textbox', { name: 'First name' }).fill('Daniel')
  await drawer.getByRole('textbox', { name: 'Last name' }).fill('Hale')
  await drawer.getByLabel('Date of birth').fill('1985-06-02')
  await drawer.getByRole('combobox', { name: 'Nationality' }).click()
  await page.getByRole('option', { name: 'British' }).click()
  await drawer.getByRole('textbox', { name: 'Email' }).fill('daniel.hale@mutrading.co.uk')
  await drawer.getByRole('textbox', { name: 'Mobile' }).fill('7700 900817')
  await drawer.getByRole('textbox', { name: 'Home address' }).fill('14 Wharf Road, London N1 7GR')

  // Act
  await drawer.getByRole('button', { name: 'Save person' }).click()
  await expect(card(page, 'Daniel Hale')).toBeVisible()
  await page.reload()

  // Assert
  await expect(card(page, 'Daniel Hale').getByText('Not sent')).toBeVisible()
})

test('giving Kenji 70% warns that ownership adds up to 110%', async ({ page }) => {
  // Arrange
  await page.goto('/onboarding/mu/people')
  await card(page, 'Kenji Mori').getByRole('button', { name: 'More for Kenji Mori' }).click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  const drawer = page.getByRole('dialog', { name: 'Edit Kenji Mori' })

  // Act
  await drawer.getByRole('spinbutton', { name: 'Ownership (%)' }).fill('70')
  await drawer.getByRole('button', { name: 'Save changes' }).click()

  // Assert
  await expect(page.getByText('110% of 100%')).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: 'Ownership adds up to 110%' })).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the People page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu/people')
      await page.getByRole('heading', { level: 1, name: 'People' }).waitFor()

      // Act
      await page.reload()
      await card(page, 'Ben Adeyemi').waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}

test('on a page taller than the window, the save bar stays at the bottom of the window', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 700 })
  await page.goto('/onboarding/mu/people')
  const next = page.getByRole('button', { name: 'Save and continue' })

  // Act
  await page.getByRole('heading', { level: 1, name: 'People' }).scrollIntoViewIfNeeded()

  // Assert
  await expect(next).toBeInViewport()
  await expect(page.getByText('Portfolio recreation. All data is fictional.')).not.toBeInViewport()
})
