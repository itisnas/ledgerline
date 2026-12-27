import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // Every test starts in its own browser, so CI's machines share them out test by test, not file by file.
  fullyParallel: true,
  // Every core of CI's machines, which run nothing else; the default is half.
  workers: process.env.CI ? '100%' : undefined,
  // The longest journeys take almost 30s, the default limit, with every core busy. Only a stuck test takes this long.
  timeout: 60_000,
  // A failed test keeps its trace (test-results), which CI uploads: `pnpm exec playwright show-trace <trace.zip>`.
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  webServer: { command: 'pnpm build && pnpm preview', port: 4173, reuseExistingServer: !process.env.CI },
  projects: [
    // Signs in once through the real pages; every other spec starts from that session.
    { name: 'sign in', testMatch: 'sign-in.setup.ts' },
    { name: 'app', dependencies: ['sign in'], use: { storageState: 'e2e/.auth/andrew.json' } },
  ],
})
