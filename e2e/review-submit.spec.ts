import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

/** Picks a setting in Demo controls, as the presenter does, then closes the sheet. */
async function demoSetting(page: Page, name: string) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  await page.getByRole('dialog', { name: 'Demo controls' }).getByRole('button', { name, exact: true }).click()
  await page.keyboard.press('Escape')
}

const pdf = (name: string) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('a scan') })

/** Section 2: Mu Trading found on Companies House, with how it trades. */
async function companyDetails(page: Page) {
  await page.goto('/onboarding/mu/company-details')
  await page.getByRole('combobox', { name: 'Country of incorporation' }).click()
  await page.getByRole('option', { name: 'United Kingdom' }).click()
  await page.getByRole('combobox', { name: 'Find your company' }).fill('Mu Trading')
  await page.getByRole('option', { name: /MU TRADING LTD/ }).click()
  await page.getByRole('textbox', { name: 'Trading name' }).fill('Mu Trading')
  await page.getByRole('textbox', { name: 'Business phone' }).fill('113 496 0712')
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('heading', { level: 1, name: 'Mu Trading' }).waitFor()
}

/** Section 4: Amara's link sent again and Ben's sent, until both are verified. */
async function people(page: Page) {
  await page.goto('/onboarding/mu/people')
  await page.getByRole('button', { name: 'Resend to Amara Kowalski' }).click()
  await page.getByRole('button', { name: 'Send ID check link to Ben Adeyemi' }).click()
  await expect(page.getByRole('article', { name: 'Ben Adeyemi' }).getByText('Verified')).toBeVisible({
    timeout: 10_000,
  })
  await expect(page.getByRole('article', { name: 'Amara Kowalski' }).getByText('Verified')).toBeVisible({
    timeout: 10_000,
  })
}

/** Section 5: the back of Andrew's licence and his selfie, then the check, until it's verified. */
async function identity(page: Page) {
  await page.goto('/onboarding/mu/verify-identity')
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Choose a file' }).click()
  await (await chooser).setFiles({ name: 'licence-back.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('a photo') })
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit identity check' }).click()
  await expect(page.getByRole('heading', { name: 'Identity verified' })).toBeVisible({ timeout: 10_000 })
}

/** Section 6: a private limited company's four documents. */
async function documents(page: Page) {
  await page.goto('/onboarding/mu/documents')

  for (const [label, file] of [
    ['Upload certificate of incorporation', 'certificate.pdf'],
    ['Upload proof of address', 'utility-bill.pdf'],
    ['Upload ownership chart', 'ownership-chart.pdf'],
    ['Upload business bank statement', 'bank-statement.pdf'],
  ]) {
    await page.getByLabel(label).setInputFiles(pdf(file))
    await expect(page.getByRole('button', { name: `Remove ${file}` })).toBeVisible()
  }

  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('heading', { level: 1, name: 'Mu Trading' }).waitFor()
}

test('Andrew finishes Mu Trading’s application and submits it: it is with compliance everywhere he looks (Journey 1)', async ({
  page,
}) => {
  // Arrange
  test.slow()
  await page.goto('/onboarding/mu')
  await demoSetting(page, 'Fast (5×)')
  await companyDetails(page)
  await people(page)
  await identity(page)
  await documents(page)
  await page.goto('/onboarding/mu/review')
  await page.getByRole('checkbox', { name: /is true and complete/ }).check()
  await page.getByRole('checkbox', { name: /I’m authorised to open an account/ }).check()
  await page.getByRole('checkbox', { name: /politically exposed person/ }).check()

  // Act
  await page.getByRole('button', { name: 'Submit application' }).click()
  await page
    .getByRole('alertdialog', { name: 'Submit Mu Trading’s application?' })
    .getByRole('button', { name: 'Submit application' })
    .click()

  // Assert
  await expect(page).toHaveURL(/\/onboarding\/mu$/)
  await expect(page.getByText(/^We’ve received your application/)).toBeVisible()
  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await sidebar.getByRole('link', { name: 'Applications' }).click()
  // The badge beside its name comes first; its stage tracker says Submitted too.
  await expect(
    page.getByRole('article', { name: 'Mu Trading' }).getByText('Submitted', { exact: true }).first(),
  ).toBeVisible()
  await sidebar.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('row', { name: /Mu Trading/ }).getByText('Submitted', { exact: true })).toBeVisible()
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme })

    test('the Declarations and review page does not shift as it loads', async ({ page }) => {
      // Arrange
      await trackLayoutShift(page)
      await page.goto('/onboarding/mu/review')
      await page.getByRole('heading', { level: 1, name: 'Declarations and review' }).waitFor()

      // Act
      await page.reload()
      await page.getByRole('article', { name: 'Documents' }).waitFor()

      // Assert
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
