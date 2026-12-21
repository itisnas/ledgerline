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

export type SignInRequest = { email: string; password: string }
export type MfaRequest = { code: string }

/** Where the sign-in code was sent, masked, e.g. "•••• ••• 4821". */
export type MfaChallenge = { codeSentTo: string }

/** Every demo user shares this password (spec: seed data). */
export const DEMO_PASSWORD = 'demo1234'
export const DEMO_EMAIL = { andrew: 'andrew@acmecorp.co.uk', nadia: 'nadia@ledgerline.io' }

type EntityType = 'Company' | 'Sub-account' | 'Fintech' | 'Fund' | 'LLP'
export type EntityStatus = 'Active' | 'Inactive' | 'Draft' | 'In review' | 'More information needed' | 'Rejected'

/** Every onboarding application has this many sections (spec: onboarding). */
export const APPLICATION_SECTIONS = 7

/** A business the user banks with, live or still an application. */
export type Entity = {
  id: string
  name: string
  type: EntityType
  status: EntityStatus
  /** The signed-in user's role in it. */
  role: Role
  /** ISO date-time. */
  updatedAt: string
  /** Sub-accounts only: the parent entity's id. */
  parentId?: string
  /** Applications in progress only: how many of the APPLICATION_SECTIONS are done. */
  sectionsComplete?: number
  /** More information needed only: how many of compliance's requests are still open. */
  openRequests?: number
}

/** Recent activity shows this many of the newest events. */
export const RECENT_ACTIVITY = 8

/** The dot beside an activity event: what kind of news it is. */
export type ActivityTone = 'danger' | 'warning' | 'info' | 'done' | 'neutral'

/** One line of the global dashboard's Recent activity. */
export type ActivityEvent = {
  id: string
  entityName: string
  message: string
  /** ISO date-time. */
  at: string
  tone: ActivityTone
}

export type Role = 'Administrator' | 'Approver' | 'Reviewer' | 'Viewer'
export const ROLES: Role[] = ['Administrator', 'Approver', 'Reviewer', 'Viewer']
export const TIME_SPEEDS: TimeSpeed[] = ['normal', 'fast']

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

/** Normal, or Fast: every backend timer runs 5× faster. */
export type TimeSpeed = 'normal' | 'fast'

/** Presenter settings from Demo controls, kept in the mock database. */
export type DemoSettings = {
  /** The signed-in user's role in each entity, by entity id. Unset means the entity's own role. */
  roles: Record<string, Role>
  timeSpeed: TimeSpeed
}

/** A change from Demo controls. Only the fields given change. */
export type DemoSettingsUpdate = {
  role?: { entityId: string; role: Role }
  timeSpeed?: TimeSpeed
}
