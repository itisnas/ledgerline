import { expect, test } from '@playwright/test'

test('the production build serves the mock API from the service worker', async ({ page }) => {
  await page.goto('/e/acme')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/mockServiceWorker\.js$/)
  const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.json()))
  expect(me).toMatchObject({ name: 'Andrew Mensah', email: 'andrew@acmecorp.co.uk' })
  const health = await page.evaluate(() => fetch('/api/v1/health').then((r) => r.status))
  expect(health).toBe(200)
})

test('the avatar menu shows the user from GET /me', async ({ page }) => {
  await page.goto('/e/acme/payments')
  await page.getByRole('button', { name: 'Account menu' }).click()
  await expect(page.getByRole('menu')).toContainText('Andrew Mensah')
  await expect(page.getByRole('menu')).toContainText('andrew@acmecorp.co.uk')
})

test('a refresh keeps the database', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard')
  const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('ledgerline-db-v1')!))
  const before = await db()
  expect(before.version).toBe(1)
  // A write from the mock backend, as a later slice would make, then a refresh.
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('ledgerline-db-v1')!)
    d.users[0].name = 'Andrew Refreshed'
    localStorage.setItem('ledgerline-db-v1', JSON.stringify(d))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Account menu' }).click()
  await expect(page.getByRole('menu')).toContainText('Andrew Refreshed')
  expect((await db()).seededAt).toBe(before.seededAt)
})
