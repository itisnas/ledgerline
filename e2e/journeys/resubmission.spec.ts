import { expect, test, type Page } from '@playwright/test'
import { demoSetting, openConsole } from '../support/steps.ts'
import { LAMBDA } from '@/server/seeds/entity-ids'

/**
 * Andrew answers compliance's two requests for Lambda Pay: a new proof of address, and Daniel Osei's date of birth
 * corrected. That starts Daniel's ID check again, so Andrew sends him a new link and waits for it.
 */
async function answerLambdasRequests(page: Page) {
  await page.goto(`/onboarding/${LAMBDA}`)
  await demoSetting(page, 'Fast (5×)')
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
  const drawer = page.getByRole('dialog', { name: 'Edit Daniel Osei' })
  await drawer.getByLabel('Date of birth').fill('1984-03-12')
  await drawer.getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('button', { name: 'Send ID check link to Daniel Osei' }).click()
  await expect(page.getByRole('article', { name: 'Daniel Osei' }).getByText('Verified')).toBeVisible({
    timeout: 10_000,
  })
  await page.getByRole('link', { name: 'Back to application overview' }).click()
}

const REVIEW_SECTIONS = [
  'Entity type',
  'Company details',
  'Business profile',
  'People',
  'Verify your identity',
  'Documents',
  'Declarations',
]

/** Nadia verifies every field of Lambda Pay, section by section. */
async function verifyLambda(page: Page) {
  await page.goto(`/compliance/applications/${LAMBDA}`)

  for (const section of REVIEW_SECTIONS) {
    await page.getByRole('navigation', { name: 'Review sections' }).getByRole('link', { name: section }).click()
    await page.getByRole('button', { name: 'Verify all unflagged' }).click()
    await expect(page.getByRole('button', { name: 'Verify all unflagged' })).toBeDisabled()
  }
}

/** Andrew sends Lambda Pay back to compliance from its overview. */
async function resubmitLambda(page: Page) {
  await page.getByRole('button', { name: 'Resubmit application' }).click()
  await page
    .getByRole('alertdialog', { name: 'Resubmit Lambda Pay’s application?' })
    .getByRole('button', { name: 'Resubmit application' })
    .click()
}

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

test('a client’s resubmission reaches the console: the bell lists it, and the old value is struck through', async ({
  page,
}) => {
  // Arrange
  await answerLambdasRequests(page)
  await resubmitLambda(page)
  await expect(page.getByText(/^We’re reviewing your application\./)).toBeVisible()
  await openConsole(page)

  // Act
  await page.getByRole('button', { name: 'Notifications, 4 new' }).click()
  await page
    .getByRole('dialog', { name: 'Notifications' })
    .getByRole('link', { name: /Lambda Pay resubmitted/ })
    .click()
  await page
    .getByRole('navigation', { name: 'Review sections' })
    .getByRole('link', { name: /Documents/ })
    .click()

  // Assert
  await expect(page.getByText(/^Resubmitted .* changed since your last review/)).toBeVisible()
  await expect(page.getByText('Previously: utility-bill.pdf')).toBeVisible()
  await expect(page.getByText('new-utility-bill.pdf')).toBeVisible()
})

test('the reviewer verifies the resubmitted case and approves it: Lambda Pay is live, and its dashboard has its accounts', async ({
  page,
}) => {
  // Arrange
  await answerLambdasRequests(page)
  await resubmitLambda(page)
  await expect(page.getByText(/^We’re reviewing your application\./)).toBeVisible()
  await openConsole(page)
  await verifyLambda(page)
  await page.getByRole('region', { name: 'Decision' }).getByRole('button', { name: 'Approve' }).click()
  const dialog = page.getByRole('dialog', { name: 'Approve Lambda Pay?' })
  await dialog.getByRole('textbox', { name: /Decision note/ }).fill('New proof of address checked. All verified.')
  await dialog.getByRole('button', { name: 'Approve' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('region', { name: 'Decision' })).toBeHidden()
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to client app' }).click()

  await page.goto(`/onboarding/${LAMBDA}`)
  // The accounts open 5 seconds after the approval, and the link to the dashboard with them.
  await page.getByRole('link', { name: 'Go to dashboard' }).waitFor({ timeout: 10_000 })

  // Act
  await page.getByRole('link', { name: 'Go to dashboard' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1, name: 'Lambda Pay' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Your accounts' }).getByRole('article')).toHaveCount(3)
})
