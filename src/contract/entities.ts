import { z } from 'zod'
import { APPLICATION_SECTIONS, IsoDateTime, Role } from './shared.ts'

export const EntityStatus = z.enum([
  'Active',
  'Inactive',
  'Draft',
  'Submitted',
  'In review',
  'More information needed',
  'Approved',
  'Rejected',
])
export type EntityStatus = z.infer<typeof EntityStatus>

export const Entity = z
  .object({
    id: z.string(),
    name: z.string(),
    type: z
      .enum(['Company', 'Sub-account', 'Fintech', 'Fund', 'LLP'])
      .optional()
      .describe('Absent until the application’s Entity type section is done.'),
    status: EntityStatus,
    role: Role.describe('The signed-in user’s role in it.'),
    updatedAt: IsoDateTime,
    parentId: z.string().optional().describe('Sub-accounts only: the parent entity’s id.'),
    sectionsComplete: z
      .number()
      .int()
      .optional()
      .describe(`Applications in progress only: how many of the ${APPLICATION_SECTIONS} sections are done.`),
    openRequests: z
      .number()
      .int()
      .optional()
      .describe('More information needed only: how many of compliance’s requests are still open.'),
  })
  .describe('A business the user banks with, live or still an application.')
export type Entity = z.infer<typeof Entity>

export const ActivityTone = z
  .enum(['danger', 'warning', 'info', 'done', 'neutral'])
  .describe('What kind of news it is.')
export type ActivityTone = z.infer<typeof ActivityTone>

export const ActivityEvent = z
  .object({ id: z.string(), entityName: z.string(), message: z.string(), at: IsoDateTime, tone: ActivityTone })
  .describe('One line of the global dashboard’s Recent activity.')
export type ActivityEvent = z.infer<typeof ActivityEvent>
