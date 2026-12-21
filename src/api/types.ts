// Wire types shared by the app and the mock API. One place, so the two can never drift.

type UserKind = 'client' | 'compliance'

export type Me = {
  id: string
  name: string
  email: string
  phone?: string
  kind: UserKind
  /** Shown under the name in the compliance console, e.g. "Compliance lead". */
  title?: string
}

export type Role = 'Administrator' | 'Approver' | 'Reviewer' | 'Viewer'

export type ServiceStatus = 'ok' | 'degraded' | 'down'
export type Service = 'payments' | 'fx' | 'onboarding'
export const SERVICES: Service[] = ['fx', 'payments', 'onboarding']
export const SERVICE_LABEL: Record<Service, string> = { fx: 'FX', payments: 'Payments', onboarding: 'Onboarding' }

export type Health = {
  status: ServiceStatus
  services: Record<Service, ServiceStatus>
  checkedAt: string
}

export type HealthMode = 'healthy' | 'degraded' | 'flaky' | 'partial' | 'down'

/** A scheduled outage, as epoch milliseconds. */
type OutageSchedule = { downAt: number; upAt: number }

/** Demo controls: how the mock backend misbehaves. */
export type DemoHealth = {
  mode: HealthMode
  /** The one service that fails in a partial outage. */
  partialService: Service
  schedule: OutageSchedule | null
}

/** A change from Demo controls. Every field is optional. */
export type DemoHealthUpdate = {
  mode?: HealthMode
  partialService?: Service
  /** true: go down in 60s for 2 minutes. false: cancel a scheduled outage. */
  scheduleOutage?: boolean
}

/** RFC 9457 problem details; `errors` maps field paths to messages for forms. */
export type Problem = {
  type?: string
  title: string
  status: number
  detail?: string
  errors?: Record<string, string>
}
