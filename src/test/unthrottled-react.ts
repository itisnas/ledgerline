import { vi } from 'vitest'

/**
 * React keeps a page's content back until its loading view has shown for 300ms, so people see no flicker; in tests it
 * made up most of the run. React keeps the `setTimeout` it finds as it loads, only for that wait, so it loads here with
 * one that doesn't wait. This runs before src/test/setup.ts, whose imports load React.
 */
const wait = globalThis.setTimeout
vi.stubGlobal('setTimeout', (callback: () => void) => wait(callback, 0))
await import('react-dom/client')
vi.unstubAllGlobals()
