import { expect, test } from '@playwright/test'
import { openConsole } from '../support/steps.ts'
import { KAPPA } from '@/server/seeds/entity-ids'

test('a reviewer opens an unclaimed case, claims it, and flags a field with a message to the client', async ({
  page,
}) => {
  // Arrange
  await openConsole(page)
  await page.goto('/compliance/applications?tab=unassigned')
  await page.getByRole('button', { name: 'More actions for Omicron Freight' }).click()
  await page.getByRole('menuitem', { name: 'Open without claiming' }).click()
  await page
    .getByRole('navigation', { name: 'Review sections' })
    .getByRole('link', { name: /Company details/ })
    .click()
  await expect(page.getByText('Unassigned. You can read it now; claim it to verify, flag and decide.')).toBeVisible()
  await page.getByRole('button', { name: 'Claim' }).click()
  await expect(page.getByRole('region', { name: 'Decision' })).toBeVisible()
  await page.getByRole('group', { name: 'Check Phone' }).getByRole('button', { name: 'Flag' }).click()

  // Act
  await page.getByRole('textbox', { name: 'Message to the client' }).fill('Please give a number we can call.')
  await page.getByRole('dialog', { name: 'Flag Phone' }).getByRole('button', { name: 'Flag' }).click()

  // Assert
  await expect(page.getByRole('dialog', { name: 'Flag Phone' })).toBeHidden()
  await expect(page.getByRole('list', { name: 'Fields' }).getByText('Please give a number we can call.')).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Review sections' }).getByRole('link', { name: /Company details/ }),
  ).toContainText('Needs information')
})

const KAPPA_NOTE = 'Thanks, Andrew. Two small things before we can finish.'

test('a reviewer sends the flagged fields as one request, and the client sees it on their overview straight away', async ({
  page,
}) => {
  // Arrange
  await openConsole(page)
  await page.goto(`/compliance/applications/${KAPPA}`)
  await page.getByRole('button', { name: /Request more information/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Request more information' })
  await dialog.getByRole('textbox', { name: /Note to the client/ }).fill(KAPPA_NOTE)
  await expect(dialog.getByText(`Compliance needs 2 things from you. ${KAPPA_NOTE}`)).toBeVisible()
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByRole('region', { name: 'Decision' })).toContainText(
    'Waiting on Andrew Mensah: 2 requests sent',
  )

  // Act
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to client app' }).click()
  await page.goto(`/onboarding/${KAPPA}`)

  // Assert
  const requests = page.getByRole('region', { name: 'Requests from compliance' })
  await expect(
    requests.getByRole('heading', { name: 'We need 2 more things before we can finish our review' }),
  ).toBeVisible()
  await expect(requests.getByText(`“${KAPPA_NOTE}”`)).toBeVisible()
  await expect(page.getByRole('article', { name: 'Company details' }).getByText('Action required')).toBeVisible()
})
