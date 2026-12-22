import { endpoints, type DemoHealthUpdate, type DemoSettingsUpdate } from '@/api/contract'
import { read, reset, write, type Db } from '../db'
import { currentHealth } from '../health'
import { route, routeWithBody } from '../http'

const OUTAGE_STARTS_IN_MS = 60_000
const OUTAGE_LASTS_MS = 120_000

/** How much faster than real time the backend's timers run (Demo controls' time speed). */
export function timeScale(db: Readonly<Db>) {
  return db.demo.timeSpeed === 'fast' ? 5 : 1
}

function scheduleOutage(db: Db) {
  const scale = timeScale(db)
  const downAt = Date.now() + OUTAGE_STARTS_IN_MS / scale
  db.health.schedule = { downAt, upAt: downAt + OUTAGE_LASTS_MS / scale }
}

function applyHealthUpdate(db: Db, update: DemoHealthUpdate) {
  if (update.partialService) db.health.partialService = update.partialService
  if (update.scheduleOutage === true) scheduleOutage(db)
  if (update.scheduleOutage === false) db.health.schedule = null
  if (update.mode) {
    db.health.mode = update.mode
    // Picking a mode by hand replaces any scheduled outage, even one set in the same update.
    db.health.schedule = null
  }
}

function applySettingsUpdate(db: Db, update: DemoSettingsUpdate) {
  if (update.role) db.demo.roles[update.role.entityId] = update.role.role
  if (update.timeSpeed) db.demo.timeSpeed = update.timeSpeed
  if (update.idChecks) db.demo.idChecks = update.idChecks
}

// Demo controls. Never delayed and never affected by outages.
export const demoHandlers = [
  route(endpoints.demoHealth, () => currentHealth()),

  routeWithBody(endpoints.updateDemoHealth, (update) => {
    write((db) => applyHealthUpdate(db, update))
    return currentHealth()
  }),

  route(endpoints.demoSettings, () => read().demo),

  routeWithBody(endpoints.updateDemoSettings, (update) => {
    write((db) => applySettingsUpdate(db, update))
    return read().demo
  }),

  // Back to the seed: every change gone, health Healthy, settings back to normal.
  route(endpoints.resetDemo, () => {
    // Resets the demo data, not the presenter: whoever is signed in stays signed in.
    const signedIn = read().sessionUserId
    reset()
    write((db) => {
      db.sessionUserId = signedIn
    })
    return read().demo
  }),
]
