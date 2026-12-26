import { z } from 'zod'
import { InternalTransfer } from './accounts.ts'
import { Currency } from './onboarding.ts'
import { UserKind } from './session.ts'
import { Role, Service, TimeSpeed } from './shared.ts'

export const HealthMode = z.enum(['healthy', 'degraded', 'flaky', 'partial', 'down'])
export type HealthMode = z.infer<typeof HealthMode>

export const DemoHealth = z
  .object({
    mode: HealthMode,
    partialService: Service.describe('The one service that fails in a partial outage.'),
    schedule: z
      .object({ downAt: z.number(), upAt: z.number() })
      .nullable()
      .describe('A scheduled outage, as epoch milliseconds.'),
  })
  .describe('Demo controls: how the mock backend misbehaves.')
export type DemoHealth = z.infer<typeof DemoHealth>

export const DemoHealthUpdate = z.object({
  mode: HealthMode.optional(),
  partialService: Service.optional(),
  scheduleOutage: z
    .boolean()
    .optional()
    .describe('true: go down in 60s for 2 minutes. false: cancel a scheduled outage.'),
})

export type DemoHealthUpdate = z.infer<typeof DemoHealthUpdate>

export const IdCheckOutcome = z
  .enum(['pass', 'fail'])
  .describe('How ID checks sent from now on end: Verified, or Failed.')
export type IdCheckOutcome = z.infer<typeof IdCheckOutcome>

export const DemoSettings = z
  .object({
    roles: z
      .record(z.string(), Role)
      .describe('The signed-in user’s role in each entity, by entity id. Unset means the entity’s own role.'),
    timeSpeed: TimeSpeed,
    idChecks: IdCheckOutcome,
  })
  .describe('Presenter settings from Demo controls, kept in the mock database.')
export type DemoSettings = z.infer<typeof DemoSettings>

export const DemoSettingsUpdate = z
  .object({
    role: z.object({ entityId: z.string(), role: Role }).optional(),
    timeSpeed: TimeSpeed.optional(),
    idChecks: IdCheckOutcome.optional(),
  })
  .describe('Only the fields given change.')
export type DemoSettingsUpdate = z.infer<typeof DemoSettingsUpdate>

export const DemoModeSwitch = z
  .object({ mode: UserKind })
  .describe('Demo controls: jump to the client app (as Andrew) or the Compliance console (as Nadia).')
export type DemoModeSwitch = z.infer<typeof DemoModeSwitch>

export const SimulateInbound = z
  .object({
    accountId: z.string().min(1, 'Choose the account to pay into'),
    currency: Currency,
    amount: InternalTransfer.shape.amount,
    payer: z.string().trim().min(1, 'Enter who is paying').max(70, 'Keep the name to 70 characters'),
  })
  .describe('Demo controls: money arriving from outside.')
export type SimulateInbound = z.infer<typeof SimulateInbound>
