import { HttpResponse, http } from 'msw'
import type { DemoHealth } from '@/api/types'
import { write } from '../db'
import { currentHealth } from '../health'
import { api } from '../http'

export type DemoHealthUpdate = Partial<Pick<DemoHealth, 'mode' | 'partialService'>> & {
  /** true: go down in 60s for 2 minutes. false: cancel a scheduled outage. */
  scheduleOutage?: boolean
}

// Demo controls. Never delayed and never affected by outages.
export const demoHandlers = [
  http.get(api('/__demo/health'), () => HttpResponse.json(currentHealth())),

  http.put(api('/__demo/health'), async ({ request }) => {
    const body = (await request.json()) as DemoHealthUpdate
    write((db) => {
      if (body.mode) db.health.mode = body.mode
      if (body.partialService) db.health.partialService = body.partialService
      if (body.scheduleOutage === true) {
        const downAt = Date.now() + 60_000
        db.health.schedule = { downAt, upAt: downAt + 120_000 }
      }
      if (body.scheduleOutage === false || body.mode) db.health.schedule = null
    })
    return HttpResponse.json(currentHealth())
  }),
]
