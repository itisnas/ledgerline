import { cleanup, configure } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach, beforeEach, vi } from 'vitest'
import { SEED_TODAY } from '@/server/seeds/today'
import { toast } from '@/web/lib/toast'

// The mock backend answers at once in tests, without a real one's wait. `API_WAIT=40 pnpm test` makes every answer take
// 40ms, so most tests that read a page before its data is in fail every time, not just now and then.
const wait = Number(import.meta.env.API_WAIT ?? 0)
vi.mock('@/server/latency', () => ({
  latency: () => (wait ? new Promise((answer) => setTimeout(answer, wait)) : Promise.resolve()),
}))

// Loading views go as soon as the data comes: a page test needn't sit through the 300ms they stay for people. The
// panel's own tests put it back (vi.unmock).
vi.mock('@/web/lib/pending-views', async (importOriginal) => {
  const { PENDING_VIEWS } = await importOriginal<typeof import('@/web/lib/pending-views')>()

  return { MIN_PENDING_MS: 0, PENDING_VIEWS: { ...PENDING_VIEWS, defaultPendingMinMs: 0 } }
})

// CI's machines are slower than ours, and the usual 1s wait runs out on them. Only a failing test waits this long.
configure({ asyncUtilTimeout: 3000 })

// Tests run in a random order, so each leaves nothing behind: no page, no toast (they live outside the page), and
// nothing the browser would remember. What only one file changes, it puts back itself.
afterEach(() => {
  cleanup()
  toast.dismiss()
  localStorage.clear()
})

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
