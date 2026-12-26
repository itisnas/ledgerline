import { endpoints } from '@/contract'
import { DEMO_USER_EMAIL, withHealthUpdate, withSettingsUpdate } from '@/domain/demo/demo-controls'
import { currentHealth } from '../health'
import { withUser } from '../guards'
import { route, routeWithBody } from '../http'
import { demoSettings, resetKeepingSession, saveDemoSettings, saveHealth, storedHealth } from '../store/demo'
import { finishSignIn } from '../store/session'
import { userWithEmail } from '../store/users'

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

  // Back to the seed: every change gone, health Healthy, settings back to normal.
  route(endpoints.resetDemo, () => {
    resetKeepingSession()

    return demoSettings()
  }),
]
