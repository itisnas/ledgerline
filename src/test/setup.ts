import { cleanup } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach, beforeEach, vi } from 'vitest'
import { SEED_TODAY } from '@/server/seeds/today'

// The mock backend answers at once in tests, without a real one's wait.
vi.mock('@/server/latency', () => ({ latency: () => Promise.resolve() }))

afterEach(cleanup)

// Every test runs on the seed's own day, so seeded dates stay as written and ages read as on the boards.
// Only Date is faked, and it keeps moving, so waits and timeouts behave as usual.
beforeEach(() =>
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${SEED_TODAY}T12:00:00Z`), shouldAdvanceTime: true }),
)
afterEach(() => vi.useRealTimers())

// jsdom has no layout or canvas, so contrast results are meaningless here; contrast is checked in a real browser.
axe.configure({ rules: [{ id: 'color-contrast', enabled: false }] })

// jsdom has no layout, so it lacks elementFromPoint; input-otp (shadcn's InputOTP) calls it to spot password-manager
// badges.
document.elementFromPoint ??= () => null

// jsdom has no layout or canvas, so these only log "not implemented": the router scrolls on every navigation, and
// with no canvas a page gets null, as a browser without one would give it.
window.scrollTo = () => {}
HTMLCanvasElement.prototype.getContext = () => null
