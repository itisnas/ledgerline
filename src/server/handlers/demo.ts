import { endpoints } from '@/contract'
import { DEMO_USER_EMAIL, withHealthUpdate, withSettingsUpdate } from '@/domain/account/demo-controls'
import { currentHealth } from '../health'
import { signedOut } from '../guards'
import { route, routeWithBody } from '../http'
import { demoSettings, resetKeepingSession, saveDemoSettings, saveHealth, storedHealth } from '../store/demo'
import { finishSignIn } from '../store/session'
import { currentUser, userWithEmail } from '../store/users'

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
  routeWithBody(endpoints.switchDemoMode, ({ mode }) => {
    if (!currentUser()) return signedOut()

    const user = userWithEmail(DEMO_USER_EMAIL[mode])
    if (!user) throw new Error(`The seed has no demo user for ${mode}`)

    finishSignIn(user.id)

    return user
  }),

  // Back to the seed: every change gone, health Healthy, settings back to normal.
  route(endpoints.resetDemo, () => {
    resetKeepingSession()

    return demoSettings()
  }),
]
