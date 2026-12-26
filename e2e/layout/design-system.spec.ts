import { expect, test, type Locator } from '@playwright/test'
import { MonthlyVolume } from '@/contract/onboarding'
import { drawnRows, expectRowsAligned, layoutShift, trackLayoutShift } from '../support/layout.ts'

const STREAMING = ['Arrives at 150ms', 'Arrives at 600ms', 'Arrives at 1,100ms']

/** How many animations run in a panel: its content's fade is one. */
const runningAnimations = (panel: Locator) =>
  panel.evaluate((element) => element.getAnimations({ subtree: true }).length)

test('reloading /design-system shifts nothing', async ({ page }) => {
  // Arrange
  await trackLayoutShift(page)
  await page.goto('/design-system')

  // Act
  await page.reload()

  // Assert
  for (const name of STREAMING) {
    const panel = page.getByRole('region', { name })
    await expect(panel).toHaveAttribute('aria-busy', 'false')
    await expect.poll(() => runningAnimations(panel), `${name} has faded in`).toBe(0)
  }
  expect(await layoutShift(page)).toBe(0)
})

for (const name of ['Stat card', 'Recent payments']) {
  test(`the gallery's ${name} skeleton draws its rows where its content does`, async ({ page }) => {
    // Arrange: the gallery shows the panel held in its skeleton beside the same panel loaded.
    const skeleton = page.getByRole('region', { name: `${name}, loading` })
    const content = page.getByRole('region', { name: `${name}, loaded` })

    // Act
    await page.goto('/design-system')

    // Assert
    await expect(skeleton).toHaveAttribute('aria-busy', 'true')
    await expect(content).toHaveAttribute('aria-busy', 'false')
    const [placeholders, lines] = await drawnRows(
      page,
      await skeleton.screenshot({ animations: 'disabled' }),
      await content.screenshot({ animations: 'disabled' }),
    )
    expectRowsAligned(name, placeholders, lines)
  })
}

for (const name of ['Disabled', 'Disabled, on']) {
  test(`the checkbox "${name}" is dimmed`, async ({ page }) => {
    // Act
    await page.goto('/design-system')

    // Assert
    await expect(page.getByRole('checkbox', { name, exact: true })).toHaveCSS('opacity', '0.5')
  })
}

test('disabled radio cards are dimmed', async ({ page }) => {
  // Act
  await page.goto('/design-system')

  // Assert
  const cards = page.getByRole('radiogroup', { name: 'Radio cards, disabled' })
  await expect(cards.getByRole('radio', { name: /Private limited company/ })).toHaveCSS('opacity', '0.5')
  await expect(cards.getByRole('radio', { name: /Fintech/ })).toHaveCSS('opacity', '0.5')
})

test('read-only choice chips are dimmed and don’t invite a click', async ({ page }) => {
  // Act
  await page.goto('/design-system')

  // Assert
  const chips = page.getByRole('radiogroup', { name: 'Read-only' })
  for (const band of MonthlyVolume.options) {
    await expect(chips.getByText(band)).toHaveCSS('opacity', '0.5')
    await expect(chips.getByRole('radio', { name: band })).toHaveCSS('cursor', 'not-allowed')
  }
})

test('a read-only textarea looks like a read-only text field', async ({ page }) => {
  // Arrange
  await page.goto('/design-system')
  const field = page.getByRole('textbox', { name: 'Read-only', exact: true })
  const look = (control: Locator) =>
    control.evaluate((element) => {
      const { backgroundColor, borderColor } = getComputedStyle(element)

      return { backgroundColor, borderColor }
    })

  // Act
  const textarea = await look(page.getByRole('textbox', { name: 'Textarea, read-only' }))

  // Assert
  expect(textarea).toEqual(await look(field))
})

test('a tab panel shows the focus ring when the keyboard reaches it', async ({ page }) => {
  // Arrange
  await page.goto('/design-system')
  await page.getByRole('tab', { name: 'All 26' }).focus()

  // Act
  await page.keyboard.press('Tab')

  // Assert
  const panel = page.getByRole('tabpanel', { name: 'All 26' })
  await expect(panel).toBeFocused()
  await expect(panel).toHaveCSS('outline-style', 'solid')
  await expect(panel).toHaveCSS('outline-width', '2px')
})

test('an underlined tab shows the focus ring when the keyboard reaches it', async ({ page }) => {
  // Arrange
  await page.goto('/design-system')
  await page.getByRole('tab', { name: 'All 26' }).focus()

  // Act
  await page.keyboard.press('ArrowRight')

  // Assert
  const tab = page.getByRole('tab', { name: 'Awaiting approval 5' })
  await expect(tab).toBeFocused()
  // The outline animates, so for a moment it is any width.
  await expect.poll(() => runningAnimations(tab)).toBe(0)
  await expect(tab).toHaveCSS('outline-style', 'solid')
  await expect(tab).toHaveCSS('outline-width', '2px')
  await expect(tab).toHaveCSS('outline-offset', '2px')
})

for (const width of [1280, 1024]) {
  test(`at ${width}px the page fits the window, with nothing to scroll sideways`, async ({ page }) => {
    // Arrange
    await page.setViewportSize({ width, height: 900 })

    // Act
    await page.goto('/design-system')

    // Assert: the last panel to arrive is in, so every section is measured.
    await expect(page.getByRole('region', { name: 'Arrives at 1,100ms' }).getByText('Awaiting approval')).toBeVisible()
    // Measured inside the body, as its scrollbar takes width from the page where one is drawn.
    const spill = await page.evaluate(() => document.body.scrollWidth - document.body.clientWidth)
    expect(spill).toBe(0)
  })
}
