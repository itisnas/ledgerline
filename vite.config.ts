import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { openApiDocument } from './src/contract/openapi.ts'

/** Publishes the API contract with the site, as openapi.json. */
function openApi(): Plugin {
  return {
    name: 'openapi',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'openapi.json', source: JSON.stringify(openApiDocument(), null, 2) })
    },
  }
}

export default defineConfig({
  // GitHub Pages serves project sites under /<repo>/; CI sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      routesDirectory: './src/web/routes',
      generatedRouteTree: './src/web/routeTree.gen.ts',
    }),
    react(),
    tailwindcss(),
    openApi(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Keeps every chunk under the 500 kB warning: MSW gets its own, and the mock backend another, with the code
          // (zod, the contract) it shares with the app. Both still preload with the page.
          groups: [
            { name: 'msw', test: /[\\/]node_modules[\\/](msw|@mswjs)[\\/]/ },
            { name: 'mock-api', test: /[\\/]src[\\/]server[\\/]/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: [
      // shadcn components import each other from here and are never edited, so the path stays theirs.
      {
        find: /^@\/components\/ui\//,
        replacement: fileURLToPath(new URL('./src/web/components/ui/', import.meta.url)),
      },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      // shadcn components import `cn` from the package; ours knows the theme's names (text-table, shadow-card).
      { find: /^cn$/, replacement: fileURLToPath(new URL('./src/web/lib/utils.ts', import.meta.url)) },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/unthrottled-react.ts', 'src/test/setup.ts'],
    // Far from the UK, so a date shown in the viewer's timezone instead of the UK's fails a test.
    env: { TZ: 'Asia/Singapore' },
    // Room for a few of the 3s waits in src/test/setup.ts, on a slow machine.
    testTimeout: 15_000,
    // A test that needs an earlier one to have run fails here, not in the change that moves it. The run prints its seed:
    // `pnpm test --sequence.seed=<seed>` repeats the order.
    sequence: { shuffle: { tests: true } },
  },
})
