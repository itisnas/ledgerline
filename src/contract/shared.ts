import { z } from 'zod'

export const Role = z.enum(['Administrator', 'Approver', 'Reviewer', 'Viewer'])
export type Role = z.infer<typeof Role>
export const ROLES = Role.options

export const TimeSpeed = z.enum(['normal', 'fast']).describe('Normal, or Fast: every backend timer runs 5× faster.')
export type TimeSpeed = z.infer<typeof TimeSpeed>

export const Service = z.enum(['fx', 'payments', 'onboarding'])
export type Service = z.infer<typeof Service>
export const SERVICES = Service.options
export const SERVICE_LABEL: Record<Service, string> = { fx: 'FX', payments: 'Payments', onboarding: 'Onboarding' }

export const ServiceStatus = z.enum(['ok', 'degraded', 'down'])
export type ServiceStatus = z.infer<typeof ServiceStatus>

/** Every demo user shares this password (spec: seed data). */
export const DEMO_PASSWORD = 'demo1234'
export const DEMO_EMAIL = {
  andrew: 'andrew@acmecorp.co.uk',
  nadia: 'nadia@ledgerline.io',
  owen: 'owen@ledgerline.io',
  sam: 'sam@northlightstudio.co.uk',
}

/** The seven onboarding sections, in the overview's order (spec: onboarding). */
export const SectionName = z.enum([
  'Entity type',
  'Company details',
  'Business profile',
  'People',
  'Verify your identity',
  'Documents',
  'Declarations and review',
])
export type SectionName = z.infer<typeof SectionName>

/** Every onboarding application has this many sections (spec: onboarding). */
export const APPLICATION_SECTIONS = SectionName.options.length

/** Recent activity shows this many of the newest events. */
export const RECENT_ACTIVITY = 8

export const IsoDateTime = z.iso.datetime()

export const IsoDate = z.iso.date()

/** What an ID check finds besides its result (spec: Compliance, the evidence panel). */
export const Liveness = z
  .number()
  .min(0)
  .max(1)
  .describe('How sure a finished ID check is that the selfie is of a live person, 0 to 1, e.g. 0.97.')

export const DocumentExpiry = IsoDate.describe('When the ID document a passed check read expires.')

/** What a finished ID check finds besides its result. A person and your own Identity both carry them. */
export const CheckFindings = z.object({ liveness: Liveness, documentExpiresOn: DocumentExpiry.optional() })
export type CheckFindings = z.infer<typeof CheckFindings>

/** The largest file an upload accepts (canvas OnbS5Identity, OnbS6Docs). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export const UploadedFile = z
  .object({ name: z.string().min(1), size: z.number().int().nonnegative().describe('In bytes.') })
  .describe('A file as the demo keeps it: its name and size, never its contents. JPG, PNG or PDF, up to 10 MB.')
export type UploadedFile = z.infer<typeof UploadedFile>

/** Which answers someone has seen, so a save can't overwrite newer ones unseen. */
export const Version = z
  .number()
  .int()
  .describe('From 1, and up by one whenever the answers change. Saving sends the one it has seen, in If-Match.')

export const Problem = z
  .object({
    type: z.string().optional(),
    title: z.string(),
    status: z.number().int(),
    detail: z.string().optional(),
    errors: z.record(z.string(), z.string()).optional().describe('Field paths to messages, for forms.'),
  })
  .describe('RFC 9457 problem details. Every error response uses this shape.')
export type Problem = z.infer<typeof Problem>

/** A number in a query string, in digits: coerced alone, an empty one would read as 0 and "1e1" as 10. */
export const queryNumber = (number: z.ZodCoercedNumber) =>
  z.preprocess((value) => (typeof value === 'string' && !/^\d+(\.\d+)?$/.test(value) ? undefined : value), number)

/** The most a page can hold. */
export const MAX_PAGE_SIZE = 100

/** Which page of a long list to answer with. */
export const PageQuery = z.strictObject({
  page: queryNumber(z.coerce.number().int().min(1)).default(1).describe('From 1; one past the end answers the last.'),
  pageSize: queryNumber(z.coerce.number().int().min(1).max(MAX_PAGE_SIZE)).default(25),
})
export type PageQuery = z.infer<typeof PageQuery>

/** A page of a long list. */
export const pageSchema = <Item extends z.ZodType>(item: Item) =>
  z.object({
    items: z.array(item),
    page: z.number().int().describe('The page this is, from 1.'),
    pageSize: z.number().int().describe('How many a page holds at most.'),
    total: z.number().int().describe('How many there are on every page together.'),
  })
