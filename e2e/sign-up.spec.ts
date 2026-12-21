import { expect, test, type Page } from '@playwright/test'
import { drawnRows, expectRowsAligned, layoutShift, trackLayoutShift } from './support.ts'

// These start signed out, not from the signed-in session the other specs share.
test.use({ storageState: { cookies: [], origins: [] } })

const application = (page: Page) => page.getByRole('region', { name: 'Your application', exact: true })

/** Sign up as Sam, as the form is filled in, up to the email code. */
async function signUpAsSam(page: Page) {
  await page.goto('/sign-in')
  await page.getByRole('link', { name: 'Create an account' }).click()
  await page.getByRole('checkbox', { name: /I agree to the Terms of service/ }).check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('We sent a 6-digit code to sam@northlightstudio.co.uk')).toBeVisible()
}

async function enterCode(page: Page) {
  await page.getByRole('textbox', { name: 'Email code' }).click()
  await page.keyboard.type('123456')
}

/** Signed up and verified: Sam is on his first-time dashboard. */
async function signUpAndVerifyAsSam(page: Page) {
  await signUpAsSam(page)
  await enterCode(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Ledgerline, Sam.')
}

test('sign up, verify the email, land on the first-time dashboard', async ({ page }) => {
  // Arrange
  await signUpAsSam(page)

  // Act
  await enterCode(page)

  // Assert
  await expect(page).toHaveURL(/\/\?view=new-user$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Ledgerline, Sam.')
  await expect(application(page)).toContainText('Northlight Studio')
  await expect(application(page)).toContainText('0 of 7 sections complete')
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('1 application')
})

test('the first-time dashboard survives a refresh', async ({ page }) => {
  // Arrange
  await signUpAndVerifyAsSam(page)

  // Act
  await page.reload()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Ledgerline, Sam.')
  await expect(application(page)).toContainText('Northlight Studio')
})

test('the email code page survives a refresh', async ({ page }) => {
  // Arrange
  await signUpAsSam(page)

  // Act
  await page.reload()

  // Assert
  await expect(page.getByText('We sent a 6-digit code to sam@northlightstudio.co.uk')).toBeVisible()
})

test('with no sign-up waiting, the email code page goes back to sign up', async ({ page }) => {
  // Act
  await page.goto('/verify-email')

  // Assert
  await expect(page).toHaveURL(/\/sign-up$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Create your account')
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} system theme`, () => {
    test.use({ colorScheme: theme })

    test('the application keeps its frame from skeleton to content, and nothing shifts', async ({ page }) => {
      // Arrange
      await signUpAndVerifyAsSam(page)
      await trackLayoutShift(page)

      // Act
      await page.reload()

      // Assert
      await expect(application(page)).toHaveAttribute('aria-busy', 'true')
      const loading = await application(page).boundingBox()
      await expect(application(page)).toHaveAttribute('aria-busy', 'false')
      expect(await application(page).boundingBox()).toEqual(loading)
      await page.waitForTimeout(500) // past any late layout work
      expect(await layoutShift(page)).toBe(0)
    })

    test('each row of the application’s skeleton is drawn where its content’s row is', async ({ page }) => {
      // Arrange: held in its skeleton.
      await signUpAndVerifyAsSam(page)
      await page.goto('/?view=new-user&state=loading')
      await expect(application(page)).toHaveAttribute('aria-busy', 'true')
      const skeleton = await application(page).screenshot({ animations: 'disabled' })

      // Act
      await page.goto('/?view=new-user')
      await expect(application(page)).toHaveAttribute('aria-busy', 'false')
      const content = await application(page).screenshot({ animations: 'disabled' })

      // Assert
      const [placeholders, lines] = await drawnRows(page, skeleton, content)
      expectRowsAligned('Your application', placeholders, lines)
    })
  })
}

test('the email code page shifts nothing as it loads', async ({ page }) => {
  // Arrange
  await signUpAsSam(page)
  await trackLayoutShift(page)

  // Act
  await page.reload()

  // Assert
  await expect(page.getByText('We sent a 6-digit code to sam@northlightstudio.co.uk')).toBeVisible()
  await page.waitForTimeout(500) // past any late layout work
  expect(await layoutShift(page)).toBe(0)
})

test.describe('after Andrew was signed in on the same browser', () => {
  test.use({ storageState: 'e2e/.auth/andrew.json' })

  test('Sam sees his own application, not one of Andrew’s', async ({ page }) => {
    // Arrange: Andrew's dashboard has loaded his entities.
    await page.goto('/')
    await expect(page.getByRole('table', { name: 'Your entities' }).getByRole('row')).toHaveCount(14)
    await signUpAsSam(page)

    // Act
    await enterCode(page)

    // Assert
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Ledgerline, Sam.')
    await expect(application(page)).toContainText('Northlight Studio')
    await expect(page.getByRole('navigation', { name: 'Main' })).toContainText('1 application')
  })
})
