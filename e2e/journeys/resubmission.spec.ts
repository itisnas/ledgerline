import { expect, test, type Page } from '@playwright/test'
import { openConsole } from '../support/steps.ts'

/** Andrew answers compliance's two requests for Lambda Pay: a new proof of address, and Daniel Osei's details saved. */
async function answerLambdasRequests(page: Page) {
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
