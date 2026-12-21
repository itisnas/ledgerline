import { HttpResponse, http } from 'msw'
import { ROLES, TIME_SPEEDS, type DemoHealthUpdate, type DemoSettingsUpdate } from '@/api/types'
import { read, reset, write, type Db } from '../db'
import { currentHealth } from '../health'
import { api } from '../http'
import { problem } from '../responses'

const OUTAGE_STARTS_IN_MS = 60_000
const OUTAGE_LASTS_MS = 120_000

function timeScale(db: Db) {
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

/** The request body comes from outside, so anything it names must be a role or speed we know. */
function isValidSettingsUpdate(update: DemoSettingsUpdate) {
  if (update.role && !ROLES.includes(update.role.role)) return false
  if (update.timeSpeed && !TIME_SPEEDS.includes(update.timeSpeed)) return false
  return true
}

function applySettingsUpdate(db: Db, update: DemoSettingsUpdate) {
  if (update.role) db.demo.roles[update.role.entityId] = update.role.role
  if (update.timeSpeed) db.demo.timeSpeed = update.timeSpeed
}

// Demo controls. Never delayed and never affected by outages.
export const demoHandlers = [
  http.get(api('/__demo/health'), () => HttpResponse.json(currentHealth())),

  http.put(api('/__demo/health'), async ({ request }) => {
    const update = (await request.json()) as DemoHealthUpdate
    write((db) => applyHealthUpdate(db, update))
    return HttpResponse.json(currentHealth())
  }),

  http.get(api('/__demo/settings'), () => HttpResponse.json(read().demo)),

  http.put(api('/__demo/settings'), async ({ request }) => {
    const update = (await request.json()) as DemoSettingsUpdate
    if (!isValidSettingsUpdate(update)) return problem(400, 'Unknown role or time speed')
    write((db) => applySettingsUpdate(db, update))
    return HttpResponse.json(read().demo)
  }),

  // Back to the seed: every change gone, health Healthy, settings back to normal.
  http.post(api('/__demo/reset'), () => {
    // Resets the demo data, not the presenter: whoever is signed in stays signed in.
    const signedIn = read().sessionUserId
    reset()
    write((db) => {
      db.sessionUserId = signedIn
    })
    return HttpResponse.json(read().demo)
  }),
]
