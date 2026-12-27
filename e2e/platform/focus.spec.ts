import { expect, test, type Locator, type Page } from '@playwright/test'
import { SIGNED_OUT } from '../support/steps.ts'
import { ACME, MU } from '@/server/seeds/entity-ids'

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
  // The page's loading version has this select too, and takes the focus with it when it goes.
  await expect(page.getByRole('region', { name: 'Your accounts' }).getByRole('article').first()).toBeVisible()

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

// The alert is opened from a menu whose item is gone once the menu closes: focus goes back to the menu's button.
test('cancelling Remove from a person’s menu gives focus back to the menu button', async ({ page }) => {
  // Arrange
  await page.goto(`/onboarding/${MU}/people`)
  const more = page.getByRole('button', { name: 'More for Ben Adeyemi' })
  await more.click()
  await page.getByRole('menuitem', { name: 'Remove' }).click()
  const alert = page.getByRole('alertdialog', { name: 'Remove Ben Adeyemi?' })
  const cancel = alert.getByRole('button', { name: 'Cancel' })
  // Tab round the alert until Cancel has focus: where focus starts depends on when the alert has opened.
  await expect(async () => {
    await page.keyboard.press('Tab')
    await expect(cancel).toBeFocused({ timeout: 200 })
  }).toPass()

  // Act
  await page.keyboard.press('Escape')

  // Assert
  await expect(alert).toBeHidden()
  await expect(more).toBeFocused()
})

test('a tab panel shows the focus ring when the keyboard reaches it', async ({ page }) => {
  // Arrange
  await page.goto('/design-system')
  await page.getByRole('tab', { name: 'All 26' }).focus()

  // Act
  await page.keyboard.press('Tab')

  // Assert
  const panel = page.getByRole('tabpanel', { name: 'All 26' })
  await expectFocusRing(panel)
})

test('an underlined tab shows the focus ring when the keyboard reaches it', async ({ page }) => {
  // Arrange
  await page.goto('/design-system')
  await page.getByRole('tab', { name: 'All 26' }).focus()

  // Act
  await page.keyboard.press('ArrowRight')

  // Assert
  const tab = page.getByRole('tab', { name: 'Awaiting approval 5' })
  await expectFocusRing(tab)
})
