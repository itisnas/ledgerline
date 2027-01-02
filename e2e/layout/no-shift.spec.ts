import { expect, test, type Locator, type Page } from '@playwright/test'
import { expectNoLayoutShift, trackLayoutShift } from '../support/layout.ts'
import { openConsole, signUpAsSam, SIGNED_OUT } from '../support/steps.ts'
import { BETA_OPERATIONS, VENDORS } from '@/server/seeds/account-ids'
import { ACME, BETA, DELTA, KAPPA, LAMBDA, MU, NU, THETA } from '@/server/seeds/entity-ids'

// Layout is the same in both themes, so these run in light only; theme paint is checked in platform/.

/** A page, and the last part of it to arrive as it loads: several, when their latencies overlap. */
type PageLoad = { path: string; lastToArrive: (page: Page) => Locator | Locator[] }

async function waitForAll(parts: Locator | Locator[]) {
  for (const part of [parts].flat()) await part.waitFor()
}

const whatHappensNext = (page: Page) => page.getByRole('region', { name: 'What happens next' })

const CLIENT_PAGES: PageLoad[] = [
  {
    path: `/entities/${ACME}`,
    lastToArrive: (page) => [
      page.getByRole('article', { name: 'Clients' }),
      page.getByRole('list', { name: 'Recent payments' }),
      page.getByRole('list', { name: 'Recent trades' }),
    ],
  },
  {
    path: `/entities/${BETA}`,
    lastToArrive: (page) => [
      page.getByRole('list', { name: 'Sub-accounts' }),
      page.getByRole('list', { name: 'Recent payments' }),
      page.getByRole('list', { name: 'Recent trades' }),
    ],
  },
  {
    path: `/entities/${THETA}`,
    lastToArrive: (page) => [page.getByText('No payments yet'), page.getByText('No trades yet')],
  },
  { path: `/entities/${DELTA}`, lastToArrive: (page) => page.getByRole('list', { name: 'Recent trades' }) },
  {
    path: `/entities/${MU}`,
    lastToArrive: (page) => page.getByRole('progressbar', { name: 'Application progress' }),
  },
  { path: `/entities/${MU}/accounts`, lastToArrive: (page) => page.getByRole('article', { name: 'Suppliers' }) },
  {
    path: `/entities/${ACME}/accounts`,
    lastToArrive: (page) => [
      page.getByRole('article', { name: 'Clients' }),
      page.getByRole('article', { name: 'Treasury, pending' }),
    ],
  },
  {
    path: `/entities/${ACME}/accounts/${VENDORS}`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Transactions in Vendors' }),
  },
  {
    path: `/entities/${BETA}/accounts/${BETA_OPERATIONS}`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Transactions in Operations' }),
  },
  {
    path: `/entities/${ACME}/transactions`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Transactions' }),
  },
  {
    path: `/entities/${ACME}/transactions?page=2`,
    lastToArrive: (page) => page.getByText('Showing 17–30 of 30'),
  },
  {
    path: `/entities/${ACME}/transactions?account=${VENDORS}&currency=GBP`,
    lastToArrive: (page) => page.getByRole('columnheader', { name: 'Running balance' }),
  },
  { path: `/entities/${THETA}/transactions`, lastToArrive: (page) => page.getByText('No transactions yet') },
  {
    path: `/entities/${MU}/transactions`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Transactions' }),
  },
  {
    path: `/entities/${ACME}/payments`,
    lastToArrive: (page) => page.getByRole('table', { name: 'All payments' }),
  },
  {
    path: `/entities/${ACME}/payments?tab=failed`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Failed' }),
  },
  {
    path: `/entities/${ACME}/payments?currency=EUR`,
    lastToArrive: (page) => page.getByRole('table', { name: 'All payments' }),
  },
  {
    path: `/entities/${ACME}/payments?payment=PAY-10482`,
    lastToArrive: (page) => page.getByRole('list', { name: 'Timeline' }),
  },
  {
    path: `/entities/${ACME}/payments?payment=BATCH-2207`,
    lastToArrive: (page) => page.getByRole('list', { name: 'Timeline' }),
  },
  { path: `/entities/${THETA}/payments`, lastToArrive: (page) => page.getByText('No payments yet') },
  { path: `/entities/${MU}/payments`, lastToArrive: (page) => page.getByRole('table', { name: 'Payments' }) },
  {
    path: `/entities/${ACME}/payees`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Payees' }),
  },
  { path: `/entities/${THETA}/payees`, lastToArrive: (page) => page.getByText('No payees yet') },
  { path: `/entities/${MU}/payees`, lastToArrive: (page) => page.getByRole('table', { name: 'Payees' }) },
  { path: '/nope', lastToArrive: (page) => page.getByText('We can’t find that page') },
  { path: '/applications', lastToArrive: (page) => page.getByRole('table', { name: 'Closed' }) },
  { path: `/onboarding/${MU}`, lastToArrive: whatHappensNext },
  { path: `/onboarding/${KAPPA}`, lastToArrive: whatHappensNext },
  { path: `/onboarding/${LAMBDA}`, lastToArrive: whatHappensNext },
  { path: `/onboarding/${NU}`, lastToArrive: whatHappensNext },
  {
    path: `/onboarding/${THETA}/live`,
    lastToArrive: (page) => page.getByRole('link', { name: 'Go to dashboard' }),
  },
  {
    path: `/onboarding/${LAMBDA}/entity-type`,
    lastToArrive: (page) => page.getByRole('region', { name: 'Your licence' }),
  },
  {
    path: `/onboarding/${MU}/company-details`,
    lastToArrive: (page) => page.getByRole('combobox', { name: 'Country of incorporation' }),
  },
  {
    path: `/onboarding/${MU}/business-profile`,
    lastToArrive: (page) => page.getByRole('group', { name: 'Countries you’ll pay or get paid from' }),
  },
  {
    path: `/onboarding/${MU}/people`,
    lastToArrive: (page) => page.getByRole('article', { name: 'Ben Adeyemi' }),
  },
  {
    path: `/onboarding/${MU}/verify-identity`,
    lastToArrive: (page) => page.getByRole('button', { name: 'Capture' }),
  },
  {
    path: `/onboarding/${MU}/documents`,
    lastToArrive: (page) => page.getByRole('listitem', { name: 'Ownership chart' }),
  },
  {
    path: `/onboarding/${MU}/review`,
    lastToArrive: (page) => page.getByRole('article', { name: 'Documents' }),
  },
]

const CONSOLE_PAGES: PageLoad[] = [
  { path: '/compliance', lastToArrive: (page) => page.getByText('1 field changed') },
  { path: '/compliance/applications', lastToArrive: (page) => page.getByRole('table', { name: 'All in review' }) },
  { path: '/settings', lastToArrive: (page) => page.getByRole('heading', { level: 1, name: 'Settings' }) },
  {
    path: `/compliance/applications/${KAPPA}?section=company`,
    lastToArrive: (page) => page.getByRole('list', { name: 'Fields' }),
  },
  {
    path: `/compliance/applications/${KAPPA}?section=people`,
    lastToArrive: (page) => page.getByRole('list', { name: 'Fields' }),
  },
  {
    path: `/compliance/applications/${KAPPA}?section=documents`,
    lastToArrive: (page) => page.getByRole('list', { name: 'Fields' }),
  },
  {
    path: `/compliance/applications/${KAPPA}?section=notes`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Audit' }),
  },
  {
    path: '/compliance/requests',
    lastToArrive: (page) => page.getByRole('table', { name: 'Sub-accounts' }),
  },
  {
    path: '/compliance/requests?tab=virtual-ibans',
    lastToArrive: (page) => page.getByRole('table', { name: 'Virtual IBANs' }),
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

test.describe('at 1024px, where the ledger is at its narrowest', () => {
  // Tall enough to show the ledger's end, where rows of the wrong height would push what's under them.
  test.use({ viewport: { width: 1024, height: 1400 } })

  testNoShiftOnReload({
    path: `/entities/${ACME}/transactions`,
    lastToArrive: (page) => page.getByRole('table', { name: 'Transactions' }),
  })
})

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
