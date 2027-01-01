import {
  type EntityStatus,
  APPLICATION_SECTIONS,
  SectionName,
  type Application,
  type ApplicationSection,
  type ApplicationSummary,
  type Entity,
  type SectionStatus,
} from '@/contract'
import { NO_DECLARATIONS } from './declarations'
import { NO_DOCUMENTS } from './documents'
import { NO_IDENTITY } from './identity'

/**
 * Not yet banking with us: Draft, Submitted, In review, More information needed or Rejected. Inactive entities still
 * have their history.
 */
export const isApplication = (entity: { status: EntityStatus }) =>
  entity.status !== 'Active' && entity.status !== 'Inactive'

/** Whether its banking screens open as a preview: in onboarding, and neither approved nor rejected. */
export const isInPreview = (entity: { status: EntityStatus }) =>
  isApplication(entity) && entity.status !== 'Approved' && entity.status !== 'Rejected'

/** Still with the client or compliance: not yet approved or rejected. */
export type OpenStatus = 'Draft' | 'Submitted' | 'In review' | 'More information needed'
export type OpenApplication = ApplicationSummary & { status: OpenStatus }

export const sectionsComplete = (application: Pick<Application, 'sections'>) =>
  application.sections.filter((section) => section.status === 'Complete').length

/** Sections complete as a whole percentage, as the overview's ring and the dashboard show it. */
export const sectionsPercent = (complete: number) => Math.round((complete / APPLICATION_SECTIONS) * 100)

export function isOpen<Held extends { status: EntityStatus }>(
  application: Held,
): application is Held & { status: OpenStatus } {
  return isInPreview(application)
}

/**
 * Whether the client can change its answers: until it submits, and again when compliance sends something back. Every
 * status is listed, so a new one needs a decision here.
 */
const EDITABLE: Record<EntityStatus, boolean> = {
  Draft: true,
  Submitted: false,
  'In review': false,
  'More information needed': true,
  Approved: false,
  Rejected: false,
  Active: false,
  Inactive: false,
}

export const isEditable = ({ status }: { status: EntityStatus }) => EDITABLE[status]

/** The sections not yet complete, in order. Submitting waits for none to be left. */
export const sectionsLeft = (application: Application) =>
  application.sections.filter((section) => section.status !== 'Complete').map((section) => section.name)

/** The requests still to answer: their section is marked Action required until the client saves it again. */
export const openRequests = (application: Application) =>
  application.requests.filter((request) =>
    application.sections.some(({ name, status }) => name === request.section && status === 'Action required'),
  )

/** Not yet sent to compliance: the only status that submits, or can be renamed. */
export const isDraft = (application: Application) => application.status === 'Draft'

/** Waiting on the client to answer compliance's requests. */
export const isSentBack = (application: Application) => application.status === 'More information needed'

/** Back with its reviewer at `at`, who picks the review up again then; its requests and their note are answered. */
export function resubmitted<A extends Application>(application: A, at: string): A {
  return { ...application, status: 'In review', requests: [], infoNote: undefined, reviewStartedAt: at }
}

/** Sent to compliance at `at`. Its sections count as finished then too, unless they already were. */
export function submitted<A extends Application>(application: A, at: string): A {
  return {
    ...application,
    status: 'Submitted',
    submittedAt: at,
    sectionsFinishedAt: application.sectionsFinishedAt ?? at,
  }
}

/** The application with one section's status changed. */
export function withSectionStatus<A extends Application>(application: A, name: SectionName, status: SectionStatus): A {
  const withStatus = (section: ApplicationSection) => (section.name === name ? { ...section, status } : section)

  return { ...application, sections: application.sections.map(withStatus) }
}

/** What a new entity is called until Company details gives it a name. */
export const NEW_ENTITY = 'New entity'

/**
 * An entity's onboarding progress, shown on the dashboard: sections done while it's open, and requests while compliance
 * waits.
 */
type Progress = { sectionsComplete?: number; openRequests?: number }

export function progressOf(application: Application | undefined): Progress {
  if (!application || !isOpen(application)) return {}

  const complete = sectionsComplete(application)
  if (application.status !== 'More information needed') return { sectionsComplete: complete }

  return { sectionsComplete: complete, openRequests: application.requests.length }
}

/** Every client's onboarding contact (spec: onboarding overview). */
export const ONBOARDING_CONTACT = { name: 'Elena Varga', email: 'onboarding@ledgerline.io', phone: '+44 20 7946 0321' }

/** A reference for an application started in this year, e.g. "APP-2026-0466" for number 466. */
export const referenceFor = (startedAt: string, serial: number) =>
  `APP-${startedAt.slice(0, 4)}-${String(serial).padStart(4, '0')}`

type DraftStart = { id: string; reference: string; entityName: string; startedAt: string }

/** A new Draft: every section Not started, nothing filled in yet, not even the entity type. */
export function newDraft({ id, reference, entityName, startedAt }: DraftStart): Application {
  return {
    id,
    reference,
    entityName,
    startedAt,
    savedAt: startedAt,
    entityType: {},
    companyDetails: {},
    businessProfile: {},
    status: 'Draft',
    sections: SectionName.options.map((name) => ({ name, status: 'Not started', version: 1 })),
    requests: [],
    people: [],
    identity: NO_IDENTITY,
    documents: NO_DOCUMENTS,
    declarations: NO_DECLARATIONS,
    contact: ONBOARDING_CONTACT,
  }
}

/** The entity a new Draft is for: the user administers it, and it has no type until Entity type is done. */
export function draftEntity(id: string, name: string, startedAt: string): Entity {
  return { id, name, status: 'Draft', role: 'Administrator', updatedAt: startedAt }
}
