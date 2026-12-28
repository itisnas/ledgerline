import { expect, test, type Page } from '@playwright/test'
import { ACME } from '@/server/seeds/entity-ids'
import { boxOf } from '../support/layout.ts'
import { demoSetting, openConsole } from '../support/steps.ts'

/** A table shown a page at a time, and a search that finds nothing in it. */
type PagedTable = {
  path: string
  name: string
  /** One of its columns' names. */
  column: string
  /** What the buttons above it say. */
  controls: string[]
  next: string
  search: RegExp
  /** What its footer says while the next page loads; the console has the whole log already. */
  loading?: string
  /** Its search shows once Filters is pressed. */
  filtersClosed?: boolean
  inConsole?: boolean
}

const TABLES: PagedTable[] = [
  {
    path: `/entities/${ACME}/transactions`,
    name: 'Transactions',
    column: 'Description',
    controls: ['All accounts', 'All currencies', 'All types', 'Any date', 'Export CSV'],
    next: 'Next page',
    search: /^Search description/,
    loading: 'Loading transactions…',
  },
  {
    path: `/entities/${ACME}/payments`,
    name: 'All payments',
    column: 'IBAN or account',
    controls: ['Filters', 'Export CSV', 'Bulk upload', 'New payment'],
    next: 'Next page',
    search: /^Search/,
    loading: 'Loading payments…',
    filtersClosed: true,
  },
  {
    path: '/compliance/audit',
    name: 'Audit log',
    column: 'Detail',
    controls: ['Action: all', 'Who: anyone', 'Last 30 days', 'Export CSV'],
    next: 'Next',
    search: /^Search/,
    inConsole: true,
  },
]

const panelOf = (page: Page, name: string) => page.getByRole('region', { name, exact: true })

for (const { path, name, column, controls, next, search, loading, filtersClosed, inConsole } of TABLES) {
  test.describe(`${name}, a page at a time`, () => {
    test.beforeEach(async ({ page }) => {
      if (inConsole) await openConsole(page)
      await page.goto(path)
      await page.getByRole('table', { name }).waitFor()
    })

    test('draws its headings and controls where they stay, before any data comes', async ({ page }) => {
      // Arrange: with every request failing, the page stays as it first draws.
      const main = page.getByRole('main')
      const boxes = () => Promise.all([column, ...controls].map((text) => boxOf(main.getByText(text, { exact: true }))))
      const loaded = await boxes()
      await demoSetting(page, 'Down')

      // Act
      await page.reload()

      // Assert
      await expect(main).toHaveAttribute('aria-busy', 'true')
      await expect(main.getByText(column, { exact: true })).toBeVisible()
      expect(await boxes()).toEqual(loaded)
    })

    if (loading) {
      test('keeps its headings and size while the next page loads, and when it fails', async ({ page }) => {
        // Arrange: every request fails, tried again for some seconds before the panel says so.
        await demoSetting(page, 'Down')
        const panel = panelOf(page, name)
        const heading = page.getByRole('columnheader', { name: column })
        const full = await boxOf(panel)
        const stays = await boxOf(heading)

        // Act
        await page.getByRole('button', { name: next, exact: true }).click()

        // Assert
        await expect(page.getByText(loading)).toBeVisible()
        expect(await boxOf(heading)).toEqual(stays)
        expect(await boxOf(panel)).toEqual(full)
        await expect(panel.getByRole('alert')).toBeVisible({ timeout: 15_000 })
        expect(await boxOf(panel)).toEqual(full)
      })
    }

    test('keeps its size on a page of fewer rows', async ({ page }) => {
      // Arrange
      const panel = panelOf(page, name)
      const full = await boxOf(panel)
      const nextPage = page.getByRole('button', { name: next, exact: true })

      // Act: to the last page.
      while (await nextPage.isEnabled()) await nextPage.click()

      // Assert
      await expect(page.getByText(/^(Showing )?(?!1–)\d+–\d+ of/)).toBeVisible()
      expect(await boxOf(panel)).toEqual(full)
    })

    test('keeps its size when nothing matches', async ({ page }) => {
      // Arrange
      if (filtersClosed) await page.getByRole('button', { name: 'Filters' }).click()
      const panel = panelOf(page, name)
      const full = await boxOf(panel)

      // Act
      await page.getByRole('searchbox', { name: search }).fill('nothing has this')

      // Assert
      await expect(page.getByRole('table', { name })).toBeHidden()
      expect(await boxOf(panel)).toEqual(full)
    })

    test('scrolls its rows under its headings', async ({ page }) => {
      // Arrange: a window too short for a page of rows.
      await page.setViewportSize({ width: 1280, height: 620 })
      const table = page.getByRole('table', { name })
      const heading = table.getByRole('columnheader').first()
      const lastRow = table.getByRole('row').last()
      const before = await boxOf(heading)

      // Act
      await page.getByRole('region', { name: `${name} table` }).focus()
      await page.keyboard.press('End')

      // Assert
      await expect(lastRow).toBeInViewport({ ratio: 1 })
      expect(await boxOf(heading)).toEqual(before)
    })
  })
}
