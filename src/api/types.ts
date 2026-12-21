// Wire types shared by the app and the mock API.

export type UserKind = 'client' | 'compliance'

export type Me = {
  id: string
  name: string
  email: string
  phone?: string
  kind: UserKind
  /** Shown under the name in the compliance console, e.g. "Compliance lead". */
  title?: string
}

export type ServiceStatus = 'ok' | 'degraded' | 'down'
export type Service = 'payments' | 'fx' | 'onboarding'
export type Health = {
  status: ServiceStatus
  services: Record<Service, ServiceStatus>
  checkedAt: string
}

export type HealthMode = 'healthy' | 'degraded' | 'flaky' | 'partial' | 'down'
/** Demo controls: how the mock backend misbehaves. */
export type DemoHealth = {
  mode: HealthMode
  /** The one service that fails in a partial outage. */
  partialService: Service
  /** A scheduled outage, as epoch ms. */
  schedule: { downAt: number; upAt: number } | null
}

/** RFC 9457 problem details; `errors` maps field paths to messages for forms. */
export type Problem = {
  type?: string
  title: string
  status: number
  detail?: string
  errors?: Record<string, string>
}
