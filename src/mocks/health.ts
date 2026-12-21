import { delay } from 'msw'
import type { DemoHealth, Health, Service, ServiceStatus } from '@/api/types'
import { read, write } from './db'
import { problem, random, setSlowdown } from './http'

const prefix = `${import.meta.env.BASE_URL}api/v1`

/** The current mode, with any scheduled outage applied. */
export function currentHealth(now = Date.now()): DemoHealth {
  const h = read().health
  if (!h.schedule) return h
  if (now >= h.schedule.upAt) {
    write((db) => {
      db.health.schedule = null
    })
    return read().health
  }
  return now >= h.schedule.downAt ? { ...h, mode: 'down' } : h
}

/** Which backend service a request belongs to, for partial outages. */
export function serviceOf(path: string): Service | null {
  if (/^\/fx\//.test(path)) return 'fx'
  if (/^\/(payments|payment-batches|internal-transfers)\b|^\/entities\/[^/]+\/(payments|approvals)\b/.test(path)) return 'payments'
  if (/^\/(applications|companies-house)\b|^\/entities$/.test(path)) return 'onboarding'
  return null
}

const SERVICE_NAMES: Record<Service, string> = { fx: 'FX', payments: 'Payments', onboarding: 'Onboarding' }

/**
 * Runs before every /api handler. Returns a failure to inject, or nothing to let the request through.
 * /health and /__demo are never affected.
 */
export async function chaos(request: Request): Promise<Response | undefined> {
  const path = new URL(request.url).pathname.slice(prefix.length)
  if (path === '/health' || path.startsWith('/__demo')) return
  const { mode, partialService } = currentHealth()
  const r = random()
  switch (mode) {
    case 'down':
      return problem(503, 'Service unavailable', { detail: 'Ledgerline is down. Try again shortly.' }, { 'Retry-After': '30' })
    case 'partial':
      if (serviceOf(path) === partialService)
        return problem(503, `${SERVICE_NAMES[partialService]} is temporarily unavailable`, {}, { 'Retry-After': '30' })
      return
    case 'degraded':
      if (r < 0.1) return problem(r < 0.05 ? 500 : 502, r < 0.05 ? 'Internal server error' : 'Bad gateway')
      return
    case 'flaky':
      if (r < 0.05) {
        await delay(15_000)
        return problem(504, 'The request timed out')
      }
      if (r < 0.35) return problem(503, 'Service unavailable')
      return
  }
}

export function healthReport(): Health {
  const { mode, partialService } = currentHealth()
  const all = (s: ServiceStatus) => ({ payments: s, fx: s, onboarding: s })
  const report = (status: ServiceStatus, services: Health['services']) => ({ status, services, checkedAt: new Date().toISOString() })
  switch (mode) {
    case 'healthy':
      return report('ok', all('ok'))
    case 'degraded':
    case 'flaky':
      return report('degraded', all('degraded'))
    case 'partial':
      return report('degraded', { ...all('ok'), [partialService]: 'down' })
    case 'down':
      return report('down', all('down'))
  }
}

setSlowdown(() => (currentHealth().mode === 'degraded' ? 3 : 1))
