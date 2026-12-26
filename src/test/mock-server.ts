import type { RequestHandler } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'

/**
 * The mock API for a test file, with any endpoints of its own. Each test starts on the seeded database, signed out,
 * and what it overrides with `server.use` ends with it. A request nothing answers fails the test.
 */
export function startMockServer(...ownHandlers: RequestHandler[]) {
  const server = setupServer(...ownHandlers, ...handlers)

  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
  beforeEach(() => reset())
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  return server
}

/**
 * A page refresh: the backend starts again from what the browser stored, and answers until the test ends. The test's own
 * `read` still sees the old backend, so ask through the API afterwards.
 */
export async function refreshPage(server: ReturnType<typeof startMockServer>) {
  vi.resetModules()
  const refreshed = await import('@/server/handlers')

  server.use(...refreshed.handlers)
}
