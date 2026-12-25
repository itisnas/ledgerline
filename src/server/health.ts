import { delay } from 'msw'
import {
  endpoints,
  SERVICE_LABEL,
  type DemoHealth,
  type Health,
  type HealthMode,
  type Service,
  type ServiceStatus,
} from '@/contract'
import { healthAt } from '@/domain/demo/demo-controls'
import { saveHealth, storedHealth } from './store/demo'
import { random } from './random'
import { problem, unavailable } from './responses'

/** The mode now, with any scheduled outage applied. An outage that has ended is cleared for good. */
export function currentHealth(): DemoHealth {
  const stored = storedHealth()
  const now = healthAt(stored, Date.now())

  if (stored.schedule && !now.schedule) saveHealth(now)

  return now
}

/** URL patterns of each backend service, for partial outages. */
const SERVICE_PATHS: { service: Service; pattern: RegExp }[] = [
  { service: 'fx', pattern: /^\/fx\// },
  { service: 'payments', pattern: /^\/(payments|payment-batches|internal-transfers)\b/ },
  { service: 'payments', pattern: /^\/entities\/[^/]+\/(payments|approvals)\b/ },
  // Not the entity list: every entity page reads it, so an onboarding outage would take banking down too.
  { service: 'onboarding', pattern: /^\/(applications|companies-house)\b/ },
]

/** Which backend service a request path belongs to, if any. */
export function serviceOf(path: string): Service | null {
  return SERVICE_PATHS.find((entry) => entry.pattern.test(path))?.service ?? null
}

function downFailure() {
  return unavailable('Service unavailable', 'Ledgerline is down. Try again shortly.')
}

function partialFailure(path: string, partialService: Service) {
  if (serviceOf(path) !== partialService) return undefined

  return unavailable(`${SERVICE_LABEL[partialService]} is temporarily unavailable`)
}

/** 10% of requests fail: half with 500, half with 502. */
function degradedFailure() {
  const roll = random()
  if (roll < 0.05) return problem(500, 'Internal server error')
  if (roll < 0.1) return problem(502, 'Bad gateway')

  return undefined
}

/** 5% hang for 15s and time out; another 30% fail with 503. */
async function flakyFailure() {
  const roll = random()
  if (roll < 0.05) {
    await delay(15_000)

    return problem(504, 'The request timed out')
  }

  if (roll < 0.35) return problem(503, 'Service unavailable')

  return undefined
}

/**
 * Runs before every /api handler. Returns the failure the current mode injects,
 * or undefined to let the request reach its real handler.
 */
export async function chaos(path: string): Promise<Response | undefined> {
  // The health check and Demo controls must keep working whatever the mode.
  if (path === endpoints.health.path || path.startsWith('/__demo')) return undefined

  const { mode, partialService } = currentHealth()
  if (mode === 'down') return downFailure()
  if (mode === 'partial') return partialFailure(path, partialService)
  if (mode === 'degraded') return degradedFailure()
  if (mode === 'flaky') return flakyFailure()

  return undefined
}

/** The overall status /health reports for each mode. */
const OVERALL: Record<HealthMode, ServiceStatus> = {
  healthy: 'ok',
  degraded: 'degraded',
  flaky: 'degraded',
  partial: 'degraded',
  down: 'down',
}

export function healthReport(): Health {
  const { mode, partialService } = currentHealth()
  // In a partial outage the other services are fine; otherwise all match the overall status.
  const serviceStatus = mode === 'partial' ? 'ok' : OVERALL[mode]
  const services: Record<Service, ServiceStatus> = {
    fx: serviceStatus,
    payments: serviceStatus,
    onboarding: serviceStatus,
  }
  if (mode === 'partial') services[partialService] = 'down'

  return { status: OVERALL[mode], services, checkedAt: new Date().toISOString() }
}
