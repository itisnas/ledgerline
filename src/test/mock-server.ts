import type { RequestHandler } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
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
