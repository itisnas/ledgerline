import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

const worker = setupWorker(...handlers)

/** Start the mock backend. Runs in production too: it is the backend. */
export function startMockApi() {
  return worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    // Fonts, assets and anything else not under /api pass straight through.
    onUnhandledFrame: 'bypass',
    quiet: import.meta.env.PROD,
  })
}
