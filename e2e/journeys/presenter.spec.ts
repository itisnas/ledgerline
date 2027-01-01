import { expect, test, type Page } from '@playwright/test'
import { boxOf, expectNoLayoutShift, trackLayoutShift } from '../support/layout.ts'
import { demoSetting, openConsole, waitForPayments } from '../support/steps.ts'
import { ACME } from '@/server/seeds/entity-ids'

const connection = (page: Page) => page.getByRole('status', { name: 'Connection' })

test('the avatar menu takes the presenter to the Compliance console as Nadia, and back to the client app as Andrew', async ({
  page,
}) => {
  // Arrange
  await openConsole(page)

  // Act
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to client app' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Andrew.')
})

test('the presenter takes the backend down: the danger banner moves nothing, and recovery says so', async ({
  page,
}) => {
  // Arrange
  await trackLayoutShift(page)
  await page.goto(`/entities/${ACME}/payments`)
  await waitForPayments(page)
  const heading = await boxOf(page.getByRole('heading', { level: 1, name: 'Payments' }))
  await demoSetting(page, 'Down')
  await expect(connection(page)).toContainText(/We can’t reach Ledgerline right now\. Showing data from \d\d:\d\d\./)
  await expect(page.getByRole('status').filter({ hasText: 'Outage' })).toBeVisible()
  expect(await boxOf(page.getByRole('heading', { level: 1 }))).toEqual(heading)

  // Act
  await demoSetting(page, 'Healthy')

  // Assert
  await expect(page.getByText('You’re back online')).toBeVisible()
  await expect(connection(page)).toHaveText('')
  await expect(page.getByRole('status').filter({ hasText: 'All systems normal' })).toBeVisible()
  await expectNoLayoutShift(page)
})

test('loading the app while the backend is down shows a recoverable page, and Retry now brings it back', async ({
  page,
}) => {
  test.setTimeout(60_000)

  // Arrange
  await page.goto(`/entities/${ACME}`)
  await demoSetting(page, 'Down')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'We can’t reach Ledgerline right now' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(page).toHaveTitle('Unavailable · Ledgerline')
  await demoSetting(page, 'Healthy')

  // Act
  await page.getByRole('button', { name: 'Retry now' }).click()

  // Assert
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme Corp')
})
