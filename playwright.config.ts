import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'pnpm build && pnpm preview', port: 4173, reuseExistingServer: !process.env.CI },
  projects: [
    // Signs in once through the real pages; every other spec starts from that session.
    { name: 'sign in', testMatch: 'sign-in.setup.ts' },
    { name: 'app', dependencies: ['sign in'], use: { storageState: 'e2e/.auth/andrew.json' } },
  ],
})
