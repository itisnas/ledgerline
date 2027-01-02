import { expect, test, type Locator } from '@playwright/test'
import { openConsole } from '../support/steps.ts'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'

// The spec's desktop range: roomy from 1360px, compact at 1280px, usable down to 1024px. The window is tall, so only
// its width can push anything out of view.
const WIDTHS = [1440, 1280, 1024]
const HEIGHT = 2000

/** Drawn whole: not scrolled out of its card, and not past the window's edge. */
const expectWhole = (locator: Locator) => expect(locator).toBeInViewport({ ratio: 1 })

/** What a box holds fits inside it: no text cut off with an ellipsis, and nothing spilling past its edges. */
async function expectFits(locator: Locator) {
  const spill = await locator.evaluate((box) => [
    box.scrollWidth - box.clientWidth,
    box.scrollHeight - box.clientHeight,
  ])
  expect(spill, `${locator} spills`).toEqual([0, 0])
}

/** The header row is drawn whole, so no column is off-screen, and each named column is there, its name not cut. */
async function expectColumns(table: Locator, names: string[]) {
  await expectWhole(table.getByRole('row').first())
  for (const name of names) {
    const header = table.getByRole('columnheader', { name, exact: true })
    await expectWhole(header)
    await expectFits(header)
  }
}

/** Where the text itself starts and ends, however wide the box around it. */
const textEdges = (locator: Locator) =>
  locator.evaluate((box) => {
    const text = document.createRange()
    text.selectNodeContents(box)
    const { left, right } = text.getBoundingClientRect()

    return { left, right }
  })

/** `names` when the window is at least `min` wide: a narrower card hides those columns, so the rest show whole. */
const shownFrom = (width: number, min: number, names: string[]) => (width >= min ? names : [])

async function expectEveryRowWhole(list: Locator) {
  await expect(list.getByRole('listitem').first()).toBeVisible()
  for (const row of await list.getByRole('listitem').all()) await expectWhole(row)
}

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: HEIGHT } })

    test('the global dashboard shows its stat cards and entity columns whole', async ({ page }) => {
      // Act
      await page.goto('/')

      // Assert
      const table = page.getByRole('table', { name: 'Your entities' })
      await expectColumns(table, ['Name', 'Type', 'Status', 'Onboarding', 'Updated'])
      await expectFits(page.getByRole('region', { name: 'Action required', exact: true }))
    })

    test('an entity’s recent payments and trades show every row whole', async ({ page }) => {
      // Act
      await page.goto(`/entities/${ACME}`)

      // Assert
      const payments = page.getByRole('list', { name: 'Recent payments' })
      await expect(payments).toBeVisible()
      await expectFits(payments.getByText('Marlow & Finch LLP'))
      for (const list of [payments, page.getByRole('list', { name: 'Recent trades' })]) {
        for (const row of await list.getByRole('listitem').all()) await expectFits(row)
      }
    })

    test('an account’s ledger shows its columns whole', async ({ page }) => {
      // Act
      await page.goto(`/entities/${ACME}/accounts/${VENDORS}`)

      // Assert
      const table = page.getByRole('table', { name: 'Transactions in Vendors' })
      await expectColumns(table, ['Date', 'Description', 'Type', 'Amount', ...shownFrom(width, 1280, ['Reference'])])
    })

    test('the entity’s ledger shows its columns whole', async ({ page }) => {
      // Act
      await page.goto(`/entities/${ACME}/transactions`)

      // Assert
      const table = page.getByRole('table', { name: 'Transactions' })
      await expectFits(table.getByRole('cell', { name: 'Southern Cross Supplies Pty Ltd' }))
      await expectColumns(table, [
        'Date and time',
        'Description',
        'Type',
        'Account',
        'Amount',
        ...shownFrom(width, 1440, ['Reference']),
      ])
    })

    test('the payments show their columns whole, and the longest payee', async ({ page }) => {
      // Act
      await page.goto(`/entities/${ACME}/payments`)

      // Assert
      const table = page.getByRole('table', { name: 'All payments' })
      await expectFits(table.getByRole('cell', { name: /BATCH-2207$/ }))
      for (const name of ['Southern Cross Supplies Pty Ltd', 'Awaiting approval']) {
        await expectFits(table.getByRole('cell', { name, exact: true }).first())
      }

      // A batch's other amounts may run out of their column, but never into who uploaded it.
      const uploader = table.getByText('Bulk batch · Sara Okafor')
      await expectFits(uploader)
      const otherAmounts = await textEdges(table.getByText('+ 6,300.00 EUR · 2,840.00 USD'))
      expect(otherAmounts.left).toBeGreaterThan((await textEdges(uploader)).right)

      await expectColumns(table, [
        'ID',
        'Payee',
        'Amount',
        'From → To',
        'Status',
        ...shownFrom(width, 1280, ['IBAN or account', 'Created']),
        ...shownFrom(width, 1440, ['Address', 'Reference']),
      ])
    })

    test('the payees show their columns whole, and the longest name', async ({ page }) => {
      // Act
      await page.goto(`/entities/${ACME}/payees`)

      // Assert
      const table = page.getByRole('table', { name: 'Payees' })
      await expectFits(table.getByRole('cell', { name: /^Southern Cross Supplies Pty Ltd/ }))
      await expectFits(table.getByRole('cell', { name: 'United Arab Emirates' }))
      await expectColumns(table, [
        'Name',
        'Country',
        'Currency',
        'Bank details',
        ...shownFrom(width, 1280, ['Last paid', 'Payments']),
      ])
    })

    test('an open batch shows each of its payments whole', async ({ page }) => {
      // Arrange
      await page.goto(`/entities/${ACME}/payments`)
      await page.getByRole('button', { name: 'Payments in BATCH-2207' }).click()

      // Act
      await page.getByRole('button', { name: 'Show all 22 payments' }).click()

      // Assert
      const table = page.getByRole('table', { name: 'All payments' })
      const inBatch = table.getByRole('row', { name: /^#\d\d / })
      await expect(inBatch).toHaveCount(22)
      for (const row of await inBatch.all()) {
        for (const cell of await row.getByRole('cell').all()) await expectFits(cell)
      }
    })

    test.describe('in the compliance console', () => {
      test('the overview shows every row of its lists whole', async ({ page }) => {
        // Arrange
        await openConsole(page)

        // Act
        await page.goto('/compliance')

        // Assert
        await expectEveryRowWhole(page.getByRole('list', { name: 'My reviews' }))
        await expectEveryRowWhole(page.getByRole('list', { name: 'Recently resubmitted' }))
      })

      test('the queue shows the columns a reviewer works from', async ({ page }) => {
        // Arrange
        await openConsole(page)

        // Act
        await page.goto('/compliance/applications')

        // Assert
        await expectColumns(page.getByRole('table', { name: 'All in review' }), [
          'Entity name',
          'Risk',
          'Time in queue',
          'Assignee',
          'Status',
          'Actions',
          ...shownFrom(width, 1280, ['Application ID']),
          ...shownFrom(width, 1440, ['Country', 'Submitted']),
        ])
      })

      test('the requests show what a reviewer decides on, whole', async ({ page }) => {
        // Arrange
        await openConsole(page)

        // Act
        await page.goto('/compliance/requests?tab=virtual-ibans')

        // Assert
        const table = page.getByRole('table', { name: 'Virtual IBANs' })
        await expectColumns(table, [
          'Parent entity',
          'Requested name',
          'Purpose',
          'Currency',
          'Status',
          'Actions',
          ...shownFrom(width, 1280, ['Requested']),
          ...shownFrom(width, 1440, ['Requester']),
        ])
        await expectFits(table.getByRole('cell', { name: 'Treasury and reserves' }))
        await expectFits(table.getByRole('cell', { name: 'Approve Treasury' }))
      })

      test('the audit log shows its columns whole', async ({ page }) => {
        // Arrange
        await openConsole(page)

        // Act
        await page.goto('/compliance/audit')

        // Assert
        const table = page.getByRole('table', { name: 'Audit log' })
        await expectColumns(table, ['When', 'Who', 'Action', 'Detail', ...shownFrom(width, 1280, ['Application'])])
      })
    })
  })
}
