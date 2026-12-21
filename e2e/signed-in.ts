import { test as base } from '@playwright/test'

/** The mock database's localStorage key (src/mocks/db.ts). */
const DB_KEY = 'ledgerline-db-v1'

/**
 * Starts every test signed in as Andrew, as after sign-in and two-step verification, so a spec can open
 * any page directly. A partial database is enough: the mock fills the rest from its seed.
 */
export const test = base.extend({
  // Playwright names this callback `use`; renamed so lint doesn't take it for a React hook.
  page: async ({ page }, run) => {
    await page.addInitScript((key) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, sessionUserId: 'u-andrew' }))
    }, DB_KEY)
    await run(page)
  },
})

export { expect } from '@playwright/test'
