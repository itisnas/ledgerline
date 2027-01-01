import { ENTITY_STATUS, PROBLEM_CODE, endpoints, type Me, type SimulateInbound } from '@/contract'
import { inboundLine } from '@/domain/banking/ledger'
import { credited } from '@/domain/banking/transfers'
import { DEMO_USER_EMAIL, withHealthUpdate, withSettingsUpdate } from '@/domain/demo/demo-controls'
import { currentHealth } from '../health'
import { withUser } from '../guards'
import { route, routeWithBody } from '../http'
import { problem } from '../responses'
import { demoSettings, resetKeepingSession, saveDemoSettings, saveHealth, storedHealth } from '../store/demo'
import { accountHeldBy, storeMovement } from '../store/entities'
import { finishSignIn } from '../store/session'
import { shortId } from '../store/short-ids'
import { userWithEmail } from '../store/users'

/** Money from outside, whatever the user's role: it's the presenter who sends it. A closed entity takes none. */
function simulateInbound(asked: SimulateInbound, user: Me) {
  const held = accountHeldBy(user.id, asked.accountId)
  if (held?.entity.status !== ENTITY_STATUS.active) return problem(PROBLEM_CODE.live_account_not_found)

  const line = inboundLine(asked, held.entity.id, { id: shortId('txn'), at: new Date().toISOString() })
  storeMovement([credited(held.account, asked.currency, asked.amount)], [line])

  return line
}

// Demo controls. Never delayed and never affected by outages.
export const demoHandlers = [
  route(endpoints.demoHealth, () => currentHealth()),

  routeWithBody(endpoints.updateDemoHealth, (update) => {
    const clock = { now: Date.now(), speed: demoSettings().timeSpeed }
    saveHealth(withHealthUpdate(storedHealth(), update, clock))

    return currentHealth()
  }),

  route(endpoints.demoSettings, demoSettings),

  routeWithBody(endpoints.updateDemoSettings, (update) => {
    saveDemoSettings(withSettingsUpdate(demoSettings(), update))

    return demoSettings()
  }),

  // The presenter jumps sides: only from a session, so it never signs in someone who hasn't.
  routeWithBody(endpoints.switchDemoMode, ({ mode }) =>
    withUser(() => {
      const other = userWithEmail(DEMO_USER_EMAIL[mode])
      if (!other) throw new Error(`The seed has no demo user for ${mode}`)

      finishSignIn(other.id)

      return other
    }),
  ),

  routeWithBody(endpoints.simulateInbound, (asked) => withUser((user) => simulateInbound(asked, user))),

  // Back to the seed: every change gone, health Healthy, settings back to normal.
  route(endpoints.resetDemo, () => {
    resetKeepingSession()

    return demoSettings()
  }),
]
