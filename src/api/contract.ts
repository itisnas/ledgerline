// The API contract: every request and response the app and the mock backend exchange, as zod
// schemas, and every endpoint that carries them. Types are inferred from the schemas, so this is
// the one place a shape is written. The OpenAPI document is built from it too (./openapi.ts).
import { z } from 'zod'

// ── Shared values ──────────────────────────────────────────────────────────────────────────────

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
export const DEMO_EMAIL = { andrew: 'andrew@acmecorp.co.uk', nadia: 'nadia@ledgerline.io', sam: 'sam@northlightstudio.co.uk' }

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

const IsoDateTime = z.iso.datetime()

// ── Errors ─────────────────────────────────────────────────────────────────────────────────────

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

// ── Session ────────────────────────────────────────────────────────────────────────────────────

export const Me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  kind: z.enum(['client', 'compliance']),
  title: z.string().optional().describe('Shown under the name in the compliance console, e.g. "Compliance lead".'),
})
export type Me = z.infer<typeof Me>

export const SignInRequest = z.object({ email: z.string(), password: z.string() })
export type SignInRequest = z.infer<typeof SignInRequest>

/** A six-digit code from a text or an email. */
const CodeRequest = z.object({ code: z.string() })

/** The shortest password sign-up accepts: the form and the API share it, so they never disagree. */
export const PASSWORD_MIN_LENGTH = 8

export const SignUpRequest = z.object({
  name: z.string().trim().min(1, 'Enter your full name'),
  email: z.email('Enter an email address'),
  phone: z.string().trim().min(1, 'Enter your mobile number').describe('With its country code, e.g. "+44 7700 900318".'),
  password: z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`),
  acceptedTerms: z.literal(true, 'Accept the terms to continue'),
})
export type SignUpRequest = z.infer<typeof SignUpRequest>

export const ResetLinkRequest = z.object({ email: z.email('Enter an email address') })

/** Says nothing about whether the email has an account, so the page can't reveal who does. */
export const ResetLinkSent = z.object({})

export const EmailChallenge = z.object({ codeSentTo: z.email().describe('The email address the sign-up code was sent to.') })
export type EmailChallenge = z.infer<typeof EmailChallenge>

export const MfaChallenge = z.object({
  codeSentTo: z.string().describe('Where the sign-in code was sent, masked, e.g. "•••• ••• 4821".'),
})
export type MfaChallenge = z.infer<typeof MfaChallenge>

export const Health = z.object({
  status: ServiceStatus,
  services: z.record(Service, ServiceStatus),
  checkedAt: IsoDateTime,
})
export type Health = z.infer<typeof Health>

// ── Entities and activity ──────────────────────────────────────────────────────────────────────

export const EntityStatus = z.enum(['Active', 'Inactive', 'Draft', 'In review', 'More information needed', 'Rejected'])
export type EntityStatus = z.infer<typeof EntityStatus>

export const Entity = z
  .object({
    id: z.string(),
    name: z.string(),
    type: z.enum(['Company', 'Sub-account', 'Fintech', 'Fund', 'LLP']).optional().describe('Absent until the application’s Entity type section is done.'),
    status: EntityStatus,
    role: Role.describe('The signed-in user’s role in it.'),
    updatedAt: IsoDateTime,
    parentId: z.string().optional().describe('Sub-accounts only: the parent entity’s id.'),
    sectionsComplete: z
      .number()
      .int()
      .optional()
      .describe(`Applications in progress only: how many of the ${APPLICATION_SECTIONS} sections are done.`),
    openRequests: z.number().int().optional().describe('More information needed only: how many of compliance’s requests are still open.'),
  })
  .describe('A business the user banks with, live or still an application.')
export type Entity = z.infer<typeof Entity>

export const ActivityTone = z.enum(['danger', 'warning', 'info', 'done', 'neutral']).describe('What kind of news it is.')
export type ActivityTone = z.infer<typeof ActivityTone>

export const ActivityEvent = z
  .object({ id: z.string(), entityName: z.string(), message: z.string(), at: IsoDateTime, tone: ActivityTone })
  .describe('One line of the global dashboard’s Recent activity.')
export type ActivityEvent = z.infer<typeof ActivityEvent>

// ── Applications ───────────────────────────────────────────────────────────────────────────────


export const SectionStatus = z.enum(['Not started', 'In progress', 'Complete', 'Action required'])
export type SectionStatus = z.infer<typeof SectionStatus>

export const IdCheckStatus = z.enum(['Not sent', 'Link sent', 'In progress', 'Verified', 'Failed'])
export type IdCheckStatus = z.infer<typeof IdCheckStatus>

export const ApplicationStatus = z.enum(['Draft', 'Submitted', 'In review', 'More information needed', 'Approved', 'Rejected'])
export type ApplicationStatus = z.infer<typeof ApplicationStatus>

export const EntityKind = z
  .enum([
    'Private limited company',
    'Public limited company',
    'LLP or partnership',
    'Sole trader',
    'Fintech (PSP)',
    'Fintech (EMI)',
    'Fintech (MSB)',
    'Fund or holding company',
  ])
  .describe('The entity type chosen in the application’s first section.')
export type EntityKind = z.infer<typeof EntityKind>

// ── Onboarding answers ─────────────────────────────────────────────────────────────────────────

export const BusinessKind = z
  .enum(['Private limited company', 'Public limited company', 'LLP or partnership', 'Sole trader', 'Fintech', 'Fund or holding company'])
  .describe('The radio cards in Entity type. A fintech’s licence type completes its EntityKind.')
export type BusinessKind = z.infer<typeof BusinessKind>

export const LicenceType = z.enum(['Payment institution (PSP)', 'E-money institution (EMI)', 'Money service business (MSB)'])
export type LicenceType = z.infer<typeof LicenceType>

export const Regulator = z.enum(['Financial Conduct Authority (UK)', 'Central Bank of Ireland', 'De Nederlandsche Bank (Netherlands)'])
export type Regulator = z.infer<typeof Regulator>

export const InvestorType = z.enum(['Professional investors', 'Institutional investors', 'High-net-worth individuals', 'Retail investors'])
export type InvestorType = z.infer<typeof InvestorType>

export const EntityTypeAnswers = z
  .object({
    business: BusinessKind.optional(),
    licenceType: LicenceType.optional().describe('Fintech only.'),
    regulator: Regulator.optional().describe('Fintech only.'),
    licenceNumber: z.string().optional().describe('Fintech only: as shown on the regulator’s register.'),
    holdsClientMoney: z.boolean().optional().describe('Fintech only.'),
    fundAdministrator: z.string().optional().describe('Fund or holding company only.'),
    investorTypes: z.array(InvestorType).optional().describe('Fund or holding company only.'),
  })
  .describe('Section 1, Entity type, as far as it has been answered. Answers that don’t apply to the chosen business are dropped.')
export type EntityTypeAnswers = z.infer<typeof EntityTypeAnswers>

/** Companies House search: fewer letters than this match too much to be useful. */
export const COMPANY_SEARCH_MIN = 3
export const COMPANY_SEARCH_LIMIT = 5

export const Country = z
  .enum([
    'United Kingdom',
    'Australia',
    'China',
    'Denmark',
    'France',
    'Germany',
    'Hong Kong',
    'Ireland',
    'Japan',
    'New Zealand',
    'Norway',
    'Singapore',
    'Sweden',
    'Switzerland',
    'United Arab Emirates',
    'United States',
  ])
  .describe('The countries the demo knows: the United Kingdom first, then the rest alphabetically.')
export type Country = z.infer<typeof Country>

export const CompanyDetailsAnswers = z
  .object({
    country: Country.optional().describe('Country of incorporation. Only the United Kingdom has a register to search.'),
    source: z
      .enum(['Companies House', 'Entered'])
      .optional()
      .describe('Companies House: picked from the register, so the registered details are the register’s. Entered: typed by the client.'),
    legalName: z.string().optional(),
    companyNumber: z.string().optional(),
    incorporatedOn: z.iso.date().optional(),
    sicCode: z.string().optional().describe('E.g. "46900 · Non-specialised wholesale trade".'),
    registeredAddress: z.string().optional(),
    tradingName: z.string().optional().describe('The name customers know the business by.'),
    tradingAddressSame: z.boolean().optional().describe('The trading address is the registered one. Taken as yes until answered.'),
    tradingAddress: z.string().optional().describe('Only when it isn’t the registered address.'),
    website: z.string().optional(),
    phoneCode: z.string().optional().describe('The dialling code, e.g. "+44".'),
    phoneNumber: z.string().optional(),
  })
  .describe('Section 2, Company details, as far as it has been answered.')
export type CompanyDetailsAnswers = z.infer<typeof CompanyDetailsAnswers>

export const Currency = z.enum(['GBP', 'EUR', 'USD', 'CHF', 'AUD', 'CAD', 'JPY', 'NZD', 'SGD', 'HKD', 'NOK', 'SEK', 'DKK', 'AED', 'CNY'])
export type Currency = z.infer<typeof Currency>

export const Industry = z.enum([
  'Wholesale trade',
  'Retail',
  'Manufacturing',
  'Technology and software',
  'Professional services',
  'Financial services',
  'Logistics and transport',
  'Construction and property',
  'Hospitality and leisure',
  'Health and care',
  'Other',
])
export type Industry = z.infer<typeof Industry>

export const FundsSource = z.enum(['Revenue from trading', 'Investment from shareholders', 'Loans or credit', 'Sale of assets', 'Grants'])
export type FundsSource = z.infer<typeof FundsSource>

export const MonthlyVolume = z.enum(['Under 100k', '100k–500k', '500k–2m', '2m–10m', 'Over 10m']).describe('Expected monthly volume, in GBP.')
export type MonthlyVolume = z.infer<typeof MonthlyVolume>

export const PaymentsPerMonth = z.enum(['Under 50', '50–200', '200–1,000', 'Over 1,000'])
export type PaymentsPerMonth = z.infer<typeof PaymentsPerMonth>

export const PaymentPurpose = z.enum(['Paying suppliers', 'Receiving customer payments', 'Currency exchange', 'Payroll', 'Intercompany', 'Investments'])
export type PaymentPurpose = z.infer<typeof PaymentPurpose>

export const DESCRIPTION_MAX = 500

export const BusinessProfileAnswers = z
  .object({
    description: z.string().max(DESCRIPTION_MAX).optional().describe('What the business does, in the client’s words.'),
    industry: Industry.optional(),
    fundsSource: FundsSource.optional().describe('Where the business’s money mainly comes from.'),
    countries: z.array(Country).optional().describe('Countries the business will pay or get paid from.'),
    currencies: z.array(Currency).optional(),
    monthlyVolume: MonthlyVolume.optional(),
    paymentsPerMonth: PaymentsPerMonth.optional(),
    purposes: z.array(PaymentPurpose).optional().describe('What the business will use Ledgerline for.'),
  })
  .describe('Section 3, Business profile, as far as it has been answered.')
export type BusinessProfileAnswers = z.infer<typeof BusinessProfileAnswers>

export const RegisteredCompany = z
  .object({
    companyNumber: z.string(),
    legalName: z.string(),
    status: z.enum(['Active', 'Dissolved']),
    incorporatedOn: z.iso.date(),
    sicCode: z.string(),
    registeredAddress: z.string(),
    town: z.string(),
  })
  .describe('A company on the (mock) Companies House register.')
export type RegisteredCompany = z.infer<typeof RegisteredCompany>

const ApplicationSection = z.object({ name: SectionName, status: SectionStatus })
export type ApplicationSection = z.infer<typeof ApplicationSection>

const InfoRequest = z
  .object({ section: SectionName, message: z.string().describe('In the compliance team’s words, shown to the client.') })
  .describe('Something compliance sent back. Open until the client resubmits.')

export const PersonRole = z.enum(['Director', 'Owner', 'Signatory'])
export type PersonRole = z.infer<typeof PersonRole>

/** An owner holds at least this share; anyone with less isn't asked about (spec: people). */
export const OWNER_MIN_PERCENT = 25

export const PersonDetails = z
  .object({
    roles: z.array(PersonRole).describe('At least one.'),
    firstName: z.string(),
    lastName: z.string(),
    dateOfBirth: z.string().describe('A date, e.g. "1990-01-19"; empty until entered.'),
    nationality: Country.optional(),
    email: z.string().describe('Where their ID check link goes.'),
    mobileCode: z.string().describe('The dialling code, e.g. "+44".'),
    mobileNumber: z.string(),
    homeAddress: z.string(),
    ownership: z.number().optional().describe(`Owners only: the percentage they hold, ${OWNER_MIN_PERCENT} to 100.`),
  })
  .describe('One person’s details, as the add-person drawer sends them. Each rule broken is a 422 on its field.')
export type PersonDetails = z.infer<typeof PersonDetails>

export const ApplicationPerson = PersonDetails.extend({
  id: z.string(),
  isYou: z.boolean().describe('The signed-in user, who verifies their own identity in Section 5.'),
  idCheck: IdCheckStatus,
  idCheckChangedAt: IsoDateTime.optional().describe('When the ID check last moved: the link sent, the check started or finished.'),
  idCheckProblem: z.string().optional().describe('Why a Failed check failed, e.g. "Photo didn’t match the ID".'),
})
export type ApplicationPerson = z.infer<typeof ApplicationPerson>

const Contact = z.object({ name: z.string(), email: z.email(), phone: z.string() })
export type Contact = z.infer<typeof Contact>

export const Application = z
  .object({
    id: z.string().describe('The entity’s id: an application and its entity share one.'),
    reference: z.string().describe('E.g. "APP-2026-0422".'),
    entityName: z.string(),
    kind: EntityKind.optional().describe('Absent until the Entity type section is done.'),
    entityType: EntityTypeAnswers,
    companyDetails: CompanyDetailsAnswers,
    businessProfile: BusinessProfileAnswers,
    status: ApplicationStatus,
    startedAt: IsoDateTime,
    savedAt: IsoDateTime.describe('When the client last saved any section; when it was started, until then.'),
    sectionsFinishedAt: IsoDateTime.optional(),
    submittedAt: IsoDateTime.optional(),
    reviewStartedAt: IsoDateTime.optional(),
    infoRequestedAt: IsoDateTime.optional(),
    decidedAt: IsoDateTime.optional(),
    reviewer: z.string().optional().describe('The compliance reviewer, once one has claimed it.'),
    rejectionReason: z.string().optional(),
    sections: z.array(ApplicationSection).length(APPLICATION_SECTIONS),
    requests: z.array(InfoRequest),
    people: z.array(ApplicationPerson),
    contact: Contact.describe('The client’s onboarding contact at Ledgerline.'),
  })
  .describe('An onboarding application: what the client has filled in, and where compliance is with it.')
export type Application = z.infer<typeof Application>

// ── Demo controls ──────────────────────────────────────────────────────────────────────────────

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
  scheduleOutage: z.boolean().optional().describe('true: go down in 60s for 2 minutes. false: cancel a scheduled outage.'),
})
export type DemoHealthUpdate = z.infer<typeof DemoHealthUpdate>

export const IdCheckOutcome = z.enum(['pass', 'fail']).describe('How ID checks sent from now on end: Verified, or Failed.')
export type IdCheckOutcome = z.infer<typeof IdCheckOutcome>

export const DemoSettings = z
  .object({
    roles: z.record(z.string(), Role).describe('The signed-in user’s role in each entity, by entity id. Unset means the entity’s own role.'),
    timeSpeed: TimeSpeed,
    idChecks: IdCheckOutcome,
  })
  .describe('Presenter settings from Demo controls, kept in the mock database.')
export type DemoSettings = z.infer<typeof DemoSettings>

export const DemoSettingsUpdate = z
  .object({ role: z.object({ entityId: z.string(), role: Role }).optional(), timeSpeed: TimeSpeed.optional(), idChecks: IdCheckOutcome.optional() })
  .describe('Only the fields given change.')
export type DemoSettingsUpdate = z.infer<typeof DemoSettingsUpdate>

// ── Endpoints ──────────────────────────────────────────────────────────────────────────────────

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** Every endpoint path is under this, relative to the site's base URL. */
export const API_PREFIX = 'api/v1'

/** How long a person takes to finish their ID check after the link is sent, at normal time speed (spec: people). */
export const ID_CHECK_SECONDS = 15

/** One API endpoint: what it is called with and what it answers. Paths are under API_PREFIX. */
/** A path's `:name` parts, e.g. `:id` in "/applications/:id". The client, the mock and the OpenAPI document all read paths with it. */
export const PATH_PARAM = /:(\w+)/g

export type Endpoint<Result, Body = undefined> = {
  method: Method
  path: string
  summary: string
  /** The query string's parameter names, e.g. ['q']. Each is required. */
  query?: readonly string[]
  /** What the request body must be. Absent when it takes none. */
  body?: z.ZodType<Body>
  response: z.ZodType<Result>
}

/** An endpoint that takes a request body. */
export type EndpointWithBody<Result, Body> = Endpoint<Result, Body> & { body: z.ZodType<Body> }

/** Any endpoint. Each one below is checked against this, and keeps its own types from its schemas. */
type AnyEndpoint = Endpoint<unknown, unknown>

export const endpoints = {
  signIn: {
    method: 'POST',
    path: '/auth/sign-in',
    summary: 'Check an email and password, then send a two-step verification code.',
    body: SignInRequest,
    response: MfaChallenge,
  } satisfies AnyEndpoint,
  mfaChallenge: {
    method: 'GET',
    path: '/auth/mfa',
    summary: 'The code waiting to be entered after a password sign-in. 401 if there is none.',
    response: MfaChallenge,
  } satisfies AnyEndpoint,
  verifyCode: {
    method: 'POST',
    path: '/auth/mfa',
    summary: 'Check the two-step verification code and start the session.',
    body: CodeRequest,
    response: Me,
  } satisfies AnyEndpoint,
  signUp: {
    method: 'POST',
    path: '/auth/sign-up',
    summary: 'Start an account, then email a code to confirm the address. 409 if the email already has one.',
    body: SignUpRequest,
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  emailChallenge: {
    method: 'GET',
    path: '/auth/verify-email',
    summary: 'The email code waiting to be entered after sign-up. 401 if there is none.',
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  verifyEmail: {
    method: 'POST',
    path: '/auth/verify-email',
    summary: 'Check the email code, create the account and start the session.',
    body: CodeRequest,
    response: Me,
  } satisfies AnyEndpoint,
  resendEmailCode: {
    method: 'POST',
    path: '/auth/verify-email/resend',
    summary: 'Email a new sign-up code. The old one stops working.',
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  sendResetLink: {
    method: 'POST',
    path: '/auth/forgot-password',
    summary: 'Email a password reset link, if the address has an account. Answers the same either way.',
    body: ResetLinkRequest,
    response: ResetLinkSent,
  } satisfies AnyEndpoint,
  me: { method: 'GET', path: '/me', summary: 'The signed-in user.', response: Me } satisfies AnyEndpoint,
  health: { method: 'GET', path: '/health', summary: 'Backend health, per service.', response: Health } satisfies AnyEndpoint,
  entities: {
    method: 'GET',
    path: '/entities',
    summary: 'Every entity the signed-in user can see, in the dashboard’s order.',
    response: z.array(Entity),
  } satisfies AnyEndpoint,
  applications: {
    method: 'GET',
    path: '/applications',
    summary: 'Every application the signed-in user has started.',
    response: z.array(Application),
  } satisfies AnyEndpoint,
  application: {
    method: 'GET',
    path: '/applications/:id',
    summary: 'One of the signed-in user’s applications. 404 if it isn’t theirs.',
    response: Application,
  } satisfies AnyEndpoint,
  startApplication: {
    method: 'POST',
    path: '/applications',
    summary: 'Start a Draft application for a new entity, called “New entity” until its details are filled in.',
    response: Application,
  } satisfies AnyEndpoint,
  saveEntityType: {
    method: 'PUT',
    path: '/applications/:id/sections/entity-type',
    summary: 'Save Section 1, Entity type, complete or not. 409 once the application is with compliance.',
    body: EntityTypeAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveCompanyDetails: {
    method: 'PUT',
    path: '/applications/:id/sections/company-details',
    summary:
      'Save Section 2, Company details, complete or not. Picked from Companies House, the registered details are the register’s, whatever the body says. 422 for a company number not on the register; 409 once the application is with compliance.',
    body: CompanyDetailsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveBusinessProfile: {
    method: 'PUT',
    path: '/applications/:id/sections/business-profile',
    summary: 'Save Section 3, Business profile, complete or not. 409 once the application is with compliance.',
    body: BusinessProfileAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  addPerson: {
    method: 'POST',
    path: '/applications/:id/people',
    summary: 'Add a director, owner or signatory to Section 4, People. Their ID check starts Not sent. 409 once the application is with compliance.',
    body: PersonDetails,
    response: Application,
  } satisfies AnyEndpoint,
  updatePerson: {
    method: 'PUT',
    path: '/applications/:id/people/:personId',
    summary: 'Change a person’s details. 404 if they aren’t on the application; 409 once it is with compliance.',
    body: PersonDetails,
    response: Application,
  } satisfies AnyEndpoint,
  removePerson: {
    method: 'DELETE',
    path: '/applications/:id/people/:personId',
    summary: 'Take a person off the application. 409 for the signed-in user, or once it is with compliance.',
    response: Application,
  } satisfies AnyEndpoint,
  sendIdCheck: {
    method: 'POST',
    path: '/applications/:id/people/:personId/id-check',
    summary: `Email a person their ID check link: Link sent, then Verified (or Failed, per Demo controls) ${ID_CHECK_SECONDS} seconds later. 409 for the signed-in user, or for a check that is under way or verified.`,
    response: Application,
  } satisfies AnyEndpoint,
  searchCompaniesHouse: {
    method: 'GET',
    path: '/companies-house/search',
    query: ['q'],
    summary: `Companies on the register whose name or number matches q, at most ${COMPANY_SEARCH_LIMIT}. 400 if q is shorter than ${COMPANY_SEARCH_MIN} letters.`,
    response: z.array(RegisteredCompany),
  } satisfies AnyEndpoint,
  activity: {
    method: 'GET',
    path: '/activity',
    summary: `The ${RECENT_ACTIVITY} newest events across the user’s entities.`,
    response: z.array(ActivityEvent),
  } satisfies AnyEndpoint,
  demoHealth: {
    method: 'GET',
    path: '/__demo/health',
    summary: 'Demo controls: how the mock backend is misbehaving.',
    response: DemoHealth,
  } satisfies AnyEndpoint,
  updateDemoHealth: {
    method: 'PUT',
    path: '/__demo/health',
    summary: 'Demo controls: change how the mock backend misbehaves.',
    body: DemoHealthUpdate,
    response: DemoHealth,
  } satisfies AnyEndpoint,
  demoSettings: {
    method: 'GET',
    path: '/__demo/settings',
    summary: 'Demo controls: presenter settings.',
    response: DemoSettings,
  } satisfies AnyEndpoint,
  updateDemoSettings: {
    method: 'PUT',
    path: '/__demo/settings',
    summary: 'Demo controls: change presenter settings.',
    body: DemoSettingsUpdate,
    response: DemoSettings,
  } satisfies AnyEndpoint,
  resetDemo: {
    method: 'POST',
    path: '/__demo/reset',
    summary: 'Demo controls: back to the seed data. Whoever is signed in stays signed in.',
    response: DemoSettings,
  } satisfies AnyEndpoint,
}
