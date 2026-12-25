import { expect, test, type Locator, type Page } from '@playwright/test'
import { SIGNED_OUT } from '../support/steps.ts'
import { ACME, MU } from '@/server/seeds/entity-ids'

const THEMES: ('light' | 'dark')[] = ['light', 'dark']

/** Reaches a control by keyboard, as only that shows the focus ring: back from it, then forward onto it. */
async function tabOnto(page: Page, control: Locator) {
  await control.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
}

async function expectFocusRing(control: Locator) {
  await expect(control).toBeFocused()
  await expect(control).toHaveCSS('outline-style', 'solid')
  await expect(control).toHaveCSS('outline-width', '2px')
}

for (const theme of THEMES) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme })

    test.describe('signed out', () => {
      test.use({ storageState: SIGNED_OUT })

      test('a checkbox shows the focus ring when the keyboard reaches it', async ({ page }) => {
        // Arrange
        await page.goto('/sign-up')
        const terms = page.getByRole('checkbox', { name: /I agree to the Terms of service/ })

        // Act
        await tabOnto(page, terms)

        // Assert
        await expectFocusRing(terms)
      })
    })

    test('a select shows the focus ring when the keyboard reaches it', async ({ page }) => {
      // Arrange
      await page.goto(`/entities/${ACME}`)
      const currency = page.getByRole('combobox', { name: 'Display total estimated balance in' })

      // Act
      await tabOnto(page, currency)

      // Assert
      await expectFocusRing(currency)
    })

    test('a combobox shows the focus ring on its box when the keyboard reaches it', async ({ page }) => {
      // Arrange
      await page.goto(`/onboarding/${MU}/company-details`)
      await page.getByRole('combobox', { name: 'Country of incorporation' }).click()
      await page.getByRole('option', { name: 'United Kingdom' }).click()
      const search = page.getByRole('combobox', { name: 'Find your company' })

      // Act
      await tabOnto(page, search)

      // Assert: the input takes focus, and its box draws the ring.
      await expect(search).toBeFocused()
      // The innermost group holding the input: its own box, inside the form's groups.
      const box = page.getByRole('group').filter({ has: search }).last()
      await expect(box).toHaveCSS('outline-style', 'solid')
      await expect(box).toHaveCSS('outline-width', '2px')
    })

    test('the first Tab stop is a link that skips the sidebar and top bar, shown once focused', async ({ page }) => {
      // Arrange
      await page.goto(`/entities/${ACME}`)
      await expect(page.getByRole('heading', { level: 1, name: 'Acme Corp' })).toBeVisible()

      // Act
      await page.keyboard.press('Tab')

      // Assert
      const skip = page.getByRole('link', { name: 'Skip to content' })
      await expect(skip).toBeFocused()
      await expect(skip).toBeVisible()
    })

    test('following the skip link moves focus to the page’s content', async ({ page }) => {
      // Arrange
      await page.goto(`/entities/${ACME}`)
      await expect(page.getByRole('heading', { level: 1, name: 'Acme Corp' })).toBeVisible()

      // Act
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')

      // Assert: no history entry either, so Back still goes back a page.
      await expect(page.getByRole('main')).toBeFocused()
      expect(page.url()).not.toContain('#')
    })
  })
}
