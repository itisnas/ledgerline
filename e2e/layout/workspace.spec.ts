import { expect, test } from '@playwright/test'
import { boxOf } from '../support/layout.ts'
import { openConsole } from '../support/steps.ts'
import { KAPPA } from '@/server/seeds/entity-ids'

/** The page clears the floating rail by 92px (spec: App shell). */
const RAIL_CLEARANCE = 92

test('moving between sections keeps the title and the fields where they were', async ({ page }) => {
  // Arrange
  await openConsole(page)
  await page.goto(`/compliance/applications/${KAPPA}?section=type`)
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
  await page.goto(`/compliance/applications/${KAPPA}?section=company`)

  // Assert
  await expect(page.getByRole('region', { name: 'Decision' })).toBeVisible()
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
  await page.goto(`/compliance/applications/${KAPPA}?section=company`)
  await expect(page.getByRole('region', { name: 'Decision' })).toBeVisible()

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
