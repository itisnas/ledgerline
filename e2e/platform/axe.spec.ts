import { createRequire } from 'node:module'
import { expect, test, type Locator, type Page } from '@playwright/test'
import type { AxeResults, RunOptions } from 'axe-core'
import { openConsole, SIGNED_OUT } from '../support/steps.ts'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, KAPPA, MU } from '@/server/seeds/entity-ids'

declare global {
  interface Window {
    axe: { run: (context: Document, options: RunOptions) => Promise<AxeResults> }
  }
}

// Contrast needs a real browser's paint, so only here. Label in Name is axe's experimental rule, turned on by name.
const AXE_OPTIONS: RunOptions = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  rules: { 'label-content-name-mismatch': { enabled: true } },
}

const AXE_SCRIPT = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

/** What axe finds on the page as it is drawn: each rule broken, with the elements that break it. */
async function axeViolations(page: Page) {
  await page.addScriptTag({ path: AXE_SCRIPT })
  const { violations } = await page.evaluate((options) => window.axe.run(document, options), AXE_OPTIONS)

  return violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
  )
}

/** Waits out a side sheet's fade, if one is open: it keeps that under reduced motion. */
const settled = (page: Page) =>
  page
    .getByRole('dialog')
    .evaluateAll((sheets) =>
      Promise.all(sheets.flatMap((sheet) => sheet.getAnimations()).map(({ finished }) => finished)),
    )

/** A page, and the last part of it to arrive as it loads. */
type AxePage = { path: string; loaded: (page: Page) => Locator }

const CLIENT_PAGES: AxePage[] = [
  { path: `/entities/${ACME}`, loaded: (page) => page.getByRole('list', { name: 'Recent trades' }) },
  {
    path: `/entities/${MU}`,
    loaded: (page) => page.getByRole('progressbar', { name: 'Application progress' }),
  },
  { path: `/entities/${ACME}/accounts`, loaded: (page) => page.getByRole('article', { name: 'Clients' }) },
  {
    path: `/entities/${ACME}/accounts/${VENDORS}`,
    loaded: (page) => page.getByRole('table', { name: 'Transactions in Vendors' }),
  },
  {
    path: `/entities/${ACME}/transactions?account=${VENDORS}&currency=GBP`,
    loaded: (page) => page.getByRole('columnheader', { name: 'Running balance' }),
  },
  {
    path: `/entities/${ACME}/payments?payment=PAY-10482`,
    loaded: (page) => page.getByRole('list', { name: 'Timeline' }),
  },
  {
    path: `/entities/${ACME}/payments?payment=BATCH-2207`,
    loaded: (page) => page.getByRole('list', { name: 'Timeline' }),
  },
  { path: `/entities/${ACME}/payees`, loaded: (page) => page.getByRole('table', { name: 'Payees' }) },
  {
    path: `/entities/${ACME}/transactions?line=INB-77120`,
    loaded: (page) => page.getByRole('dialog', { name: 'Inbound payment' }),
  },
  {
    path: `/entities/${MU}/transactions`,
    loaded: (page) => page.getByRole('table', { name: 'Transactions' }),
  },
  { path: '/applications', loaded: (page) => page.getByRole('table', { name: 'Closed' }) },
  {
    path: `/onboarding/${MU}/company-details`,
    loaded: (page) => page.getByRole('combobox', { name: 'Country of incorporation' }),
  },
  {
    path: '/design-system',
    loaded: (page) => page.getByRole('region', { name: 'Arrives at 1,100ms' }).getByText('Awaiting approval'),
  },
]

const CONSOLE_PAGES: AxePage[] = [
  { path: '/compliance', loaded: (page) => page.getByText('1 field changed') },
  {
    path: `/compliance/applications/${KAPPA}?section=company`,
    loaded: (page) => page.getByRole('list', { name: 'Fields' }),
  },
  {
    path: '/compliance/applications/rho?section=company',
    loaded: (page) => page.getByRole('list', { name: 'Fields' }),
  },
  {
    path: `/compliance/applications/${KAPPA}?section=notes`,
    loaded: (page) => page.getByRole('table', { name: 'Audit' }),
  },
  { path: '/compliance/requests', loaded: (page) => page.getByRole('table', { name: 'Sub-accounts' }) },
  { path: '/compliance/audit', loaded: (page) => page.getByRole('table', { name: 'Audit log' }) },
]

/**
 * The desktop the spec designs for, in both themes, as each has its own contrast; and 200% zoom on it, where wide tables
 * and lists scroll in their cards, once.
 */
const SCREENS: { name: string; size: { width: number; height: number }; theme: 'light' | 'dark' }[] = [
  { name: '1280px, light theme', size: { width: 1280, height: 800 }, theme: 'light' },
  { name: '1280px, dark theme', size: { width: 1280, height: 800 }, theme: 'dark' },
  { name: '200% zoom', size: { width: 640, height: 400 }, theme: 'light' },
]

for (const { name, size, theme } of SCREENS) {
  test.describe(name, () => {
    // Reduced motion, so panels draw at once: mid-fade, axe would measure their text half transparent.
    test.use({ viewport: size, colorScheme: theme, reducedMotion: 'reduce' })

    test.describe('signed out', () => {
      test.use({ storageState: SIGNED_OUT })

      test('/sign-in has no accessibility violations', async ({ page }) => {
        // Arrange
        await page.goto('/sign-in')
        await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor()

        // Act
        const violations = await axeViolations(page)

        // Assert
        expect(violations).toEqual([])
      })
    })

    for (const { path, loaded } of CLIENT_PAGES) {
      test(`${path} has no accessibility violations`, async ({ page }) => {
        // Arrange
        await page.goto(path)
        await loaded(page).waitFor()
        await settled(page)

        // Act
        const violations = await axeViolations(page)

        // Assert
        expect(violations).toEqual([])
      })
    }

    for (const { path, loaded } of CONSOLE_PAGES) {
      test(`${path} has no accessibility violations`, async ({ page }) => {
        // Arrange
        await openConsole(page)
        await page.goto(path)
        await loaded(page).waitFor()

        // Act
        const violations = await axeViolations(page)

        // Assert
        expect(violations).toEqual([])
      })
    }
  })
}
