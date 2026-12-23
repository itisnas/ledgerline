import { expect, test, type Page } from '@playwright/test'
import { layoutShift, trackLayoutShift } from './support.ts'

// Each console item, and its count where it has one (spec: Compliance shell; canvas Sidebar).
const CONSOLE_ITEMS: [string, string][] = [
  ['Overview', 'Overview'],
  ['Applications', 'Applications2'],
  ['Sub-account requests', 'Sub-account requests3'],
  ['Screening', 'Screening'],
  ['Audit log', 'Audit log'],
]

async function switchFromAvatarMenu(page: Page, to: 'Switch to Compliance console' | 'Switch to client app') {
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: to }).click()
}

test('Nadia’s sign-in opens the Compliance console: its own sidebar, and a top bar that says it is internal', async ({
  page,
}) => {
  // Arrange
  await page.goto('/sign-in')

  // Act
  await page.getByRole('button', { name: 'Sign in as Nadia (compliance)' }).click()
  await page.getByRole('textbox', { name: 'Verification code' }).click()
  await page.keyboard.type('123456')

  // Assert
  await expect(page).toHaveURL(/\/compliance$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview')
  await expect(page.getByText('Internal · Ledgerline staff only')).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByText('Compliance', { exact: true })).toBeVisible()
  for (const [name, text] of CONSOLE_ITEMS)
    await expect(nav.getByRole('link', { name: new RegExp(`^${name}( \\d+)?$`) })).toHaveText(text)
  await expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('button', { name: /Switch entity/ })).toHaveCount(0)
})

test('the avatar menu takes the presenter from the client app to the Compliance console', async ({ page }) => {
  // Arrange
  await page.goto('/')

  // Act
  await switchFromAvatarMenu(page, 'Switch to Compliance console')

  // Assert
  await expect(page).toHaveURL(/\/compliance$/)
  await expect(page.getByText('Internal · Ledgerline staff only')).toBeVisible()
})

test('in the console, the avatar menu says who the presenter is now: Nadia, the compliance lead', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await switchFromAvatarMenu(page, 'Switch to Compliance console')
  await expect(page).toHaveURL(/\/compliance$/)

  // Act
  await page.getByRole('button', { name: 'Account menu' }).click()

  // Assert
  const menu = page.getByRole('menu')
  await expect(menu.getByText('Nadia Karim · Compliance lead')).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Switch to client app' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Settings' })).toHaveCount(0)
})

test('resetting the demo from the console keeps the presenter in the console', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await switchFromAvatarMenu(page, 'Switch to Compliance console')
  await expect(page).toHaveURL(/\/compliance$/)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Audit log' }).click()
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Demo controls' })

  // Act
  await sheet.getByRole('button', { name: 'Reset demo data' }).click()
  await sheet.getByRole('group', { name: 'Reset all demo data?' }).getByRole('button', { name: 'Reset' }).click()

  // Assert
  await expect(page).toHaveURL(/\/compliance$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview')
})

test('the avatar menu takes the presenter from the console back to the client app, as Andrew', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await switchFromAvatarMenu(page, 'Switch to Compliance console')
  await expect(page).toHaveURL(/\/compliance$/)

  // Act
  await switchFromAvatarMenu(page, 'Switch to client app')

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Andrew.')
})

test('Demo controls switch to the Compliance console too', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await page.getByRole('button', { name: 'Demo', exact: true }).click()

  // Act
  await page.getByRole('button', { name: 'Switch to Compliance console' }).click()

  // Assert
  await expect(page).toHaveURL(/\/compliance$/)
  await expect(page.getByRole('dialog', { name: 'Demo controls' })).toHaveCount(0)
})

test('a console page that isn’t built yet says which slice brings it', async ({ page }) => {
  // Arrange
  await page.goto('/')
  await switchFromAvatarMenu(page, 'Switch to Compliance console')

  // Act
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Audit log' }).click()

  // Assert
  await expect(page).toHaveURL(/\/compliance\/audit$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Audit log')
  await expect(page.getByText('Audit log arrives in slice 3.9.')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(/Compliance.*Audit log/)
})

for (const theme of ['light', 'dark'] as const) {
  test.describe(`${theme} system theme`, () => {
    test.use({ colorScheme: theme })

    test('the console does not shift as it loads', async ({ page }) => {
      // Arrange
      await page.goto('/')
      await switchFromAvatarMenu(page, 'Switch to Compliance console')
      await expect(page).toHaveURL(/\/compliance$/)
      await trackLayoutShift(page)

      // Act
      await page.reload()
      await page.getByRole('heading', { level: 1, name: 'Overview' }).waitFor()
      await page.getByText('1 field changed').waitFor()

      // Assert
      await page.waitForTimeout(500)
      expect(await layoutShift(page)).toBe(0)
    })
  })
}
