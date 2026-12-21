import { HttpResponse, http } from 'msw'
import type { DemoHealthUpdate } from '@/api/types'
import { write, type Db } from '../db'
import { currentHealth } from '../health'
import { api } from '../http'

const OUTAGE_STARTS_IN_MS = 60_000
const OUTAGE_LASTS_MS = 120_000

function scheduleOutage(db: Db) {
  const downAt = Date.now() + OUTAGE_STARTS_IN_MS
  db.health.schedule = { downAt, upAt: downAt + OUTAGE_LASTS_MS }
}

function applyUpdate(db: Db, update: DemoHealthUpdate) {
  if (update.partialService) db.health.partialService = update.partialService
  if (update.scheduleOutage === true) scheduleOutage(db)
  if (update.scheduleOutage === false) db.health.schedule = null
  if (update.mode) {
    db.health.mode = update.mode
    // Picking a mode by hand replaces any scheduled outage, even one set in the same update.
    db.health.schedule = null
  }
}

// Demo controls. Never delayed and never affected by outages.
export const demoHandlers = [
  http.get(api('/__demo/health'), () => HttpResponse.json(currentHealth())),

  http.put(api('/__demo/health'), async ({ request }) => {
    const update = (await request.json()) as DemoHealthUpdate
    write((db) => applyUpdate(db, update))
    return HttpResponse.json(currentHealth())
  }),
]
