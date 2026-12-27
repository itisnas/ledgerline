import { expect, test } from '@playwright/test'
import { boxOf } from '../support/layout.ts'
import { ACME, LAMBDA, MU } from '@/server/seeds/entity-ids'

test('the sidebar sits on the frame beside the inset page', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 900 })

  // Act
  await page.goto(`/entities/${ACME}/payments`)

  // Assert
  expect(await page.getByRole('navigation', { name: 'Main' }).boundingBox()).toEqual({
    x: 8,
    y: 8,
    width: 240,
    height: 884,
  })
})

test('collapsed, the sidebar is a floating rail the page clears', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/entities/${ACME}/payments`)

  // Act
  await page.getByRole('banner').getByRole('button', { name: 'Collapse sidebar' }).click()

  // Assert: a 52px card 16px from the start edge, centred down the window, clear of the page title
  const rail = await boxOf(page.getByRole('navigation', { name: 'Main' }))
  expect(rail.x).toBe(16)
  expect(rail.width).toBe(52)
  expect(rail.y + rail.height / 2).toBeCloseTo(450, 0)
  const title = await boxOf(page.getByRole('heading', { level: 1 }))
  expect(title.x).toBeGreaterThan(rail.x + rail.width)
})

test('the rail is remembered, labels its icons with tooltips, and expands again', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/entities/${ACME}/payments`)
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await page.reload()
  const nav = page.getByRole('navigation', { name: 'Main' })
  // The shell draws before the page loads; hover once it has, as the starting shell is replaced then.
  await expect(page.getByRole('button', { name: /^Acme Corp, .*switch entity$/ })).toBeVisible()
  await nav.getByRole('link', { name: 'Trades' }).hover()
  await expect(page.getByRole('tooltip')).toHaveText('Trades')

  // Act
  await page.getByRole('button', { name: 'Expand sidebar' }).click()

  // Assert
  expect((await boxOf(nav)).width).toBe(240)
})

test('a new page opens at its top, though the last one was scrolled', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 400 })
  // Both pages' data is cached, so the second opens at once, with no loading view to shorten the page between them.
  await page.goto('/')
  await page.getByRole('heading', { level: 1, name: 'Hello, Andrew.' }).waitFor()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Applications' }).click()
  // The list, not its loading view, which has the same heading and gives way to the page, scroll and all.
  await page.getByRole('list', { name: 'Summary' }).waitFor()
  await page.getByText('Portfolio recreation. All data is fictional.').scrollIntoViewIfNeeded()
  await expect(page.getByRole('heading', { level: 1, name: 'Applications' })).not.toBeInViewport()

  // Act
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeInViewport()
})

test('below 1024px the sidebar opens as a sheet from the top bar', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 900, height: 800 })
  await page.goto(`/entities/${ACME}/payments`)
  // The page, not the shell drawn while it starts: that one is replaced, sheet and all, when the page arrives.
  await page.getByRole('tablist', { name: 'Payments' }).waitFor()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)

  // Act
  await page.getByRole('banner').getByRole('button', { name: 'Expand sidebar' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Trades' }).click()

  // Assert: the link goes there, and the sheet closes behind it
  await expect(page).toHaveURL(new RegExp(`/entities/${ACME}/trades$`))
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('on a wide window the save bar spans the main area, under the disclaimer (canvas OnbS2Company)', async ({
  page,
}) => {
  // Arrange
  const shellPadding = 24
  await page.setViewportSize({ width: 2000, height: 900 })
  await page.goto(`/onboarding/${MU}/company-details`)
  const saveState = page.getByText(/^Section 2 of 7 · (Last saved|Saving)/)
  const disclaimer = page.getByText('Portfolio recreation. All data is fictional.')
  // The disclaimer draws with the shell, before the page that pushes it down.
  await expect(saveState).toBeVisible()

  // Act
  await disclaimer.scrollIntoViewIfNeeded()

  // Assert: the disclaimer's line spans the main area, from the sidebar to the window's edge or scrollbar
  const area = await boxOf(disclaimer)
  const state = await boxOf(saveState)
  const next = await boxOf(page.getByRole('button', { name: 'Save and continue' }))
  expect(state.x).toBeCloseTo(area.x + shellPadding, 0)
  expect(next.x + next.width).toBeCloseTo(area.x + area.width - shellPadding, 0)
  expect(area.y + area.height).toBeLessThan(next.y)
})

test('on a page taller than the window, the save bar stays at the bottom of the window', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1440, height: 700 })
  await page.goto(`/onboarding/${MU}/people`)
  const next = page.getByRole('button', { name: 'Save and continue' })

  // Act
  await page.getByRole('heading', { level: 1, name: 'People' }).scrollIntoViewIfNeeded()

  // Assert
  await expect(next).toBeInViewport()
  await expect(page.getByText('Portfolio recreation. All data is fictional.')).not.toBeInViewport()
})

test('the save buttons stay in view at the bottom of the window', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1280, height: 720 })

  // Act
  await page.goto(`/onboarding/${LAMBDA}/entity-type`)

  // Assert
  await expect(page.getByRole('button', { name: 'Save and continue' })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Save and exit' })).toBeInViewport()
})
