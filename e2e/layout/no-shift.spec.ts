import { expect, test, type Locator, type Page } from '@playwright/test'
import { expectNoLayoutShift, trackLayoutShift } from '../support/layout.ts'
import { openConsole, signUpAsSam, SIGNED_OUT } from '../support/steps.ts'

// Layout is the same in both themes, so these run in light only; theme paint is checked in platform/.

/** A page, and the last part of it to arrive as it loads: several, when their latencies overlap. */
type PageLoad = { path: string; lastToArrive: (page: Page) => Locator | Locator[] }

async function waitForAll(parts: Locator | Locator[]) {
  for (const part of [parts].flat()) await part.waitFor()
}

const whatHappensNext = (page: Page) => page.getByRole('region', { name: 'What happens next' })

const CLIENT_PAGES: PageLoad[] = [
  {
    path: '/e/acme',
    lastToArrive: (page) => [
      page.getByRole('article', { name: 'Clients' }),
      page.getByRole('list', { name: 'Recent payments' }),
      page.getByRole('list', { name: 'Recent trades' }),
    ],
  },
  {
    path: '/e/beta',
    lastToArrive: (page) => [
      page.getByRole('list', { name: 'Sub-accounts' }),
      page.getByRole('list', { name: 'Recent payments' }),
      page.getByRole('list', { name: 'Recent trades' }),
    ],
  },
  { path: '/e/theta', lastToArrive: (page) => [page.getByText('No payments yet'), page.getByText('No trades yet')] },
  { path: '/e/delta', lastToArrive: (page) => page.getByRole('list', { name: 'Recent trades' }) },
  { path: '/e/acme/payments', lastToArrive: (page) => page.getByRole('heading', { level: 1, name: 'Payments' }) },
  { path: '/nope', lastToArrive: (page) => page.getByText('We can’t find that page') },
  { path: '/applications', lastToArrive: (page) => page.getByRole('table', { name: 'Closed' }) },
  { path: '/onboarding/mu', lastToArrive: whatHappensNext },
  { path: '/onboarding/kappa', lastToArrive: whatHappensNext },
  { path: '/onboarding/lambda', lastToArrive: whatHappensNext },
  { path: '/onboarding/nu', lastToArrive: whatHappensNext },
  { path: '/onboarding/theta/live', lastToArrive: (page) => page.getByRole('link', { name: 'Go to dashboard' }) },
  {
    path: '/onboarding/lambda/entity-type',
    lastToArrive: (page) => page.getByRole('region', { name: 'Your licence' }),
  },
  {
    path: '/onboarding/mu/company-details',
    lastToArrive: (page) => page.getByRole('combobox', { name: 'Country of incorporation' }),
  },
  {
    path: '/onboarding/mu/business-profile',
    lastToArrive: (page) => page.getByRole('group', { name: 'Countries you’ll pay or get paid from' }),
  },
  { path: '/onboarding/mu/people', lastToArrive: (page) => page.getByRole('article', { name: 'Ben Adeyemi' }) },
  { path: '/onboarding/mu/verify-identity', lastToArrive: (page) => page.getByRole('button', { name: 'Capture' }) },
  {
    path: '/onboarding/mu/documents',
    lastToArrive: (page) => page.getByRole('listitem', { name: 'Ownership chart' }),
  },
  { path: '/onboarding/mu/review', lastToArrive: (page) => page.getByRole('article', { name: 'Documents' }) },
]

const CONSOLE_PAGES: PageLoad[] = [
  { path: '/compliance', lastToArrive: (page) => page.getByText('1 field changed') },
  { path: '/compliance/applications', lastToArrive: (page) => page.getByRole('table', { name: 'All in review' }) },
  {
    path: '/compliance/applications/kappa?section=company',
    lastToArrive: (page) => page.getByRole('list', { name: 'Fields' }),
  },
  {
    path: '/compliance/applications/kappa?section=notes',
    lastToArrive: (page) => page.getByRole('table', { name: 'Audit' }),
  },
  { path: '/compliance/audit', lastToArrive: (page) => page.getByRole('table', { name: 'Audit log' }) },
]

/** One test per page: opened once, then reloaded with layout shift counted, so the data is as a return visit has it. */
function testNoShiftOnReload({ path, lastToArrive }: PageLoad) {
  test(`${path} does not shift as it loads`, async ({ page }) => {
    // Arrange
    await page.goto(path)
    await waitForAll(lastToArrive(page))
    await trackLayoutShift(page)

    // Act
    await page.reload()

    // Assert
    await waitForAll(lastToArrive(page))
    await expectNoLayoutShift(page)
  })
}

CLIENT_PAGES.forEach(testNoShiftOnReload)

test.describe('in the console', () => {
  test.beforeEach(async ({ page }) => {
    await openConsole(page)
  })

  CONSOLE_PAGES.forEach(testNoShiftOnReload)
})

test.describe('signed out', () => {
  test.use({ storageState: SIGNED_OUT })

  testNoShiftOnReload({
    path: '/forgot-password',
    lastToArrive: (page) => page.getByRole('heading', { name: 'Reset your password' }),
  })

  test('sign in and the code page shift nothing', async ({ page }) => {
    // Arrange
    await trackLayoutShift(page)
    await page.goto('/sign-in')

    // Act
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()

    // Assert
    await expect(page.getByText('We sent a code to •••• ••• 4821')).toBeVisible()
    await expectNoLayoutShift(page)
  })

  test('the email code page does not shift as it loads', async ({ page }) => {
    // Arrange
    await signUpAsSam(page)
    await trackLayoutShift(page)

    // Act
    await page.reload()

    // Assert
    await expect(page.getByText('We sent a 6-digit code to sam@northlightstudio.co.uk')).toBeVisible()
    await expectNoLayoutShift(page)
  })
})
