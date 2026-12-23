import { expect, test, type Locator, type Page } from '@playwright/test'
import { answerLambdasRequests, layoutShift, resubmitLambda, trackLayoutShift } from './support.ts'

/** The presenter switches from Andrew's account to Nadia's, in the console. */
async function openConsole(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to Compliance console' }).click()
  await expect(page).toHaveURL(/\/compliance$/)
}

/** Where an element is drawn; fails loudly when it isn't, so a layout check can't pass on nothing. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error(`${locator} is not on the page`)

  return box
}

/** The page clears the floating rail by 92px (spec: App shell). */
const RAIL_CLEARANCE = 92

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

test('a reviewer resolves a PEP hit as a false positive, and the case drops to Low risk', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.goto('/compliance/applications/kappa')
  const sections = page.getByRole('navigation', { name: 'Review sections' })
  await sections.getByRole('link', { name: /Screening/ }).click()
  await page.getByRole('button', { name: 'Review PEP hit' }).click()
  const sheet = page.getByRole('dialog', { name: 'PEP hit' })

  // Act
  await sheet.getByRole('radio', { name: /False positive/ }).check()
  await sheet.getByRole('textbox', { name: /Note/ }).fill('Different date of birth and nationality. Not our applicant.')
  await sheet.getByRole('button', { name: 'Resolve hit' }).click()

  // Assert
  await expect(sheet).toBeHidden()
  await expect(page.getByRole('complementary', { name: 'Application' }).getByText('Low risk')).toBeVisible()
  await expect(sections.getByRole('link', { name: /Screening/ })).toContainText('Resolved')
})

test('a lead overrides the risk rating with a reason', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.goto('/compliance/applications/kappa?section=risk')
  await page.getByRole('button', { name: 'Override rating…' }).click()

  // Act
  await page.getByRole('group', { name: 'Rating' }).getByRole('button', { name: 'High' }).click()
  await page.getByRole('textbox', { name: 'Reason' }).fill('Cash-heavy customers the factors don’t see.')
  await page.getByRole('button', { name: 'Save override' }).click()

  // Assert
  await expect(page.getByRole('complementary', { name: 'Application' }).getByText('High risk')).toBeVisible()
  await expect(page.getByText('Nadia Karim set it to High: Cash-heavy customers the factors don’t see.')).toBeVisible()
})

test('the workspace opens without shifting its layout', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await trackLayoutShift(page)

  // Act
  await page.goto('/compliance/applications/kappa?section=company')
  await expect(page.getByRole('list', { name: 'Fields' })).toBeVisible()

  // Assert
  expect(await layoutShift(page)).toBe(0)
})

test('moving between sections keeps the title and the fields where they were', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.goto('/compliance/applications/kappa?section=type')
  const title = await boxOf(page.getByRole('heading', { name: 'Entity type', level: 2 }))
  const fields = await boxOf(page.getByRole('list', { name: 'Fields' }))

  // Act
  await page
    .getByRole('navigation', { name: 'Review sections' })
    .getByRole('link', { name: /Company details/ })
    .click()

  // Assert
  const nextTitle = await boxOf(page.getByRole('heading', { name: 'Company details', level: 2 }))
  const nextFields = await boxOf(page.getByRole('list', { name: 'Fields' }))
  expect(nextTitle.y).toBe(title.y)
  expect(nextFields.y).toBe(fields.y)
})

test('opening a case from the queue draws its loading view, then the case', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.goto('/compliance/applications')

  // Act
  await page.getByRole('link', { name: 'Open Kappa Logistics' }).click()

  // Assert
  await expect(page.getByRole('region', { name: 'Loading case' })).toHaveAttribute('aria-busy', 'true')
  await expect(page.getByRole('complementary', { name: 'Application' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Loading case' })).toBeHidden()
})

test('on a wide screen the workspace fills the panel edge to edge, as the canvas does', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 2000, height: 1200 })
  await openConsole(page)

  // Act
  await page.goto('/compliance/applications/kappa?section=company')

  // Assert
  const panel = await boxOf(page.getByRole('main'))
  const start = await boxOf(page.getByRole('complementary', { name: 'Application' }))
  const section = await boxOf(page.getByRole('region', { name: 'Company details' }))
  const decision = await boxOf(page.getByRole('region', { name: 'Decision' }))
  expect(start.x).toBe(panel.x)
  expect(section.x + section.width).toBe(panel.x + panel.width)
  expect(decision.width).toBe(panel.width)
  await expect(page.getByText('Portfolio recreation. All data is fictional.')).toBeHidden()
})

test('with the sidebar collapsed to the rail, the workspace columns clear the rail and the decision bar spans the panel', async ({
  page,
}) => {
  // Arrange
  await page.setViewportSize({ width: 2000, height: 1200 })
  await openConsole(page)
  await page.goto('/compliance/applications/kappa?section=company')

  // Act
  await page.getByRole('banner').getByRole('button', { name: 'Collapse sidebar' }).click()

  // Assert
  const panel = await boxOf(page.getByRole('main'))
  const start = await boxOf(page.getByRole('complementary', { name: 'Application' }))
  const section = await boxOf(page.getByRole('region', { name: 'Company details' }))
  const decision = await boxOf(page.getByRole('region', { name: 'Decision' }))
  expect(start.x).toBe(panel.x + RAIL_CLEARANCE)
  expect(section.x + section.width).toBe(panel.x + panel.width)
  expect(decision.x).toBe(panel.x)
  expect(decision.width).toBe(panel.width)
})

const KAPPA_NOTE = 'Thanks, Andrew. Two small things before we can finish.'

/** Nadia opens Kappa's request: its two flags, and a note of her own. */
async function draftKappasRequest(page: Page) {
  await openConsole(page)
  await page.goto('/compliance/applications/kappa')
  await page.getByRole('button', { name: /Request more information/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Request more information' })
  await dialog.getByRole('textbox', { name: /Note to the client/ }).fill(KAPPA_NOTE)

  return dialog
}

test('a reviewer sends the flagged fields as one request, and the case waits on the client', async ({ page }) => {
  // Arrange
  const dialog = await draftKappasRequest(page)
  await expect(dialog.getByText(`Compliance needs 2 things from you. ${KAPPA_NOTE}`)).toBeVisible()

  // Act
  await dialog.getByRole('button', { name: 'Send request' }).click()

  // Assert
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('region', { name: 'Decision' })).toContainText(
    'Waiting on Andrew Mensah: 2 requests sent',
  )
  await expect(page.getByRole('complementary', { name: 'Application' }).getByText('Waiting on client')).toBeVisible()
})

test('the client sees compliance’s request on their overview straight away', async ({ page }) => {
  // Arrange
  const dialog = await draftKappasRequest(page)
  await dialog.getByRole('button', { name: 'Send request' }).click()
  await expect(dialog).toBeHidden()

  // Act
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to client app' }).click()
  await page.goto('/onboarding/kappa')

  // Assert
  const requests = page.getByRole('region', { name: 'Requests from compliance' })
  await expect(
    requests.getByRole('heading', { name: 'We need 2 more things before we can finish our review' }),
  ).toBeVisible()
  await expect(requests.getByText(`“${KAPPA_NOTE}”`)).toBeVisible()
  await expect(page.getByRole('article', { name: 'Company details' }).getByText('Action required')).toBeVisible()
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
