import { endpoints } from '@/contract'
import { withHealthUpdate, withSettingsUpdate } from '@/domain/demo-controls'
import { currentHealth } from '../health'
import { route, routeWithBody } from '../http'
import { demoSettings, resetKeepingSession, saveDemoSettings, saveHealth, storedHealth } from '../store/demo'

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

  // Back to the seed: every change gone, health Healthy, settings back to normal.
  route(endpoints.resetDemo, () => {
    resetKeepingSession()

    return demoSettings()
  }),
]
