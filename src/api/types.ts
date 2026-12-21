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
export type Health = {
  status: ServiceStatus
  services: { payments: ServiceStatus; fx: ServiceStatus; onboarding: ServiceStatus }
  checkedAt: string
}

/** RFC 9457 problem details; `errors` maps field paths to messages for forms. */
export type Problem = {
  type?: string
  title: string
  status: number
  detail?: string
  errors?: Record<string, string>
}
