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
          // Keeps every chunk under the 500 kB warning. The mock backend loads after the app (src/main.tsx), so never group
          // it with code they share (zod, the contract): the page would wait for all of it again.
          groups: [
            { name: 'msw', test: /[\\/]node_modules[\\/](msw|@mswjs)[\\/]/ },
            // The icons every first visit loads, in one file: each in its own, they are hardly compressed.
            { name: 'icons', test: /lucide-react/, tags: ['$initial'] },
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
