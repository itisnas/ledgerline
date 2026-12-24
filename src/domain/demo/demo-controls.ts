import {
  DEMO_EMAIL,
  type DemoHealth,
  type DemoHealthUpdate,
  type DemoSettings,
  type DemoSettingsUpdate,
  type Role,
  type TimeSpeed,
  type UserKind,
} from '@/contract'
import { TIME_SCALE } from './time-speed'

/** Who the presenter becomes on each side of the demo (spec: Demo controls, Mode). */
export const DEMO_USER_EMAIL: Record<UserKind, string> = { client: DEMO_EMAIL.andrew, compliance: DEMO_EMAIL.nadia }

/** A scheduled outage starts a minute after it's set and lasts two, at normal time speed. */
const OUTAGE_STARTS_IN_MS = 60_000
const OUTAGE_LASTS_MS = 120_000

type Clock = { now: number; speed: TimeSpeed }

function outageFrom({ now, speed }: Clock): DemoHealth['schedule'] {
  const scale = TIME_SCALE[speed]
  const downAt = now + OUTAGE_STARTS_IN_MS / scale

  return { downAt, upAt: downAt + OUTAGE_LASTS_MS / scale }
}

/** The fields given change. Picking a mode by hand replaces any scheduled outage, even one set in the same update. */
export function withHealthUpdate(health: DemoHealth, update: DemoHealthUpdate, clock: Clock): DemoHealth {
  let changed = { ...health }

  if (update.partialService) changed = { ...changed, partialService: update.partialService }
  if (update.scheduleOutage === true) changed = { ...changed, schedule: outageFrom(clock) }
  if (update.scheduleOutage === false) changed = { ...changed, schedule: null }
  // Last, so a mode picked by hand wins over an outage set in the same update.
  if (update.mode) changed = { ...changed, mode: update.mode, schedule: null }

  return changed
}

type WithRole = { id: string; role: Role }

/** The user's role in an entity: the one Demo controls chose, else the entity's own (spec: Demo controls). */
export const roleIn = (entity: WithRole, settings: DemoSettings): Role => settings.roles[entity.id] ?? entity.role

/** The fields given change; a role is set for its one entity. */
export function withSettingsUpdate(settings: DemoSettings, update: DemoSettingsUpdate): DemoSettings {
  let changed = { ...settings }

  if (update.role) changed = { ...changed, roles: { ...changed.roles, [update.role.entityId]: update.role.role } }
  if (update.timeSpeed) changed = { ...changed, timeSpeed: update.timeSpeed }
  if (update.idChecks) changed = { ...changed, idChecks: update.idChecks }

  return changed
}

/** Health at a moment: a scheduled outage is down between its times, and over (gone) once it ends. */
export function healthAt(health: DemoHealth, now: number): DemoHealth {
  const { schedule } = health
  if (!schedule || now < schedule.downAt) return health

  if (now >= schedule.upAt) return { ...health, schedule: null }

  return { ...health, mode: 'down' }
}
