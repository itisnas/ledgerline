import { APPLICATION_SECTIONS, type Application, type SectionStatus } from '@/contract'
import { sectionsComplete } from '@/domain/applications'
import { formatDate, formatDayAndTime, plural, upperFirst } from '@/web/lib/format'

const LEGEND_ORDER: SectionStatus[] = ['Complete', 'In progress', 'Action required', 'Not started']

/** "3 complete · 2 in progress · 2 not started": each status that has sections, in the board's order. */
export function legendOf(application: Application) {
  return LEGEND_ORDER.map((status) => [status, application.sections.filter((section) => section.status === status).length] as const)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${count} ${status.toLowerCase()}`)
    .join(' · ')
}

export type Stage = { label: string; caption: string }

const IN_REVIEW_LATER: Stage = { label: 'In review', caption: 'Usually 2 working days' }
const APPROVED_LATER: Stage = { label: 'Approved', caption: 'Accounts and IBANs issued' }

/** A Draft's four stages; the first is where it is (canvas OnbOverview, Draft). */
export function draftStages(application: Application): Stage[] {
  return [
    { label: 'Draft', caption: `Started ${formatDate(application.startedAt)}` },
    { label: 'Submitted', caption: `When all ${APPLICATION_SECTIONS} sections are done` },
    IN_REVIEW_LATER,
    APPROVED_LATER,
  ]
}

/** When it was sent to compliance. A Submitted application always knows. */
export function submittedAtOf(application: Application) {
  if (!application.submittedAt) throw new Error(`${application.entityName}’s application has no submit time`)

  return application.submittedAt
}

/** A Submitted application's stages; the second is where it is (canvas OnbSubmitted). */
export function submittedStages(application: Application): Stage[] {
  const submittedAt = submittedAtOf(application)
  const finishedAt = application.sectionsFinishedAt ?? submittedAt

  return [
    { label: 'Draft', caption: `Finished ${formatDate(finishedAt)}` },
    { label: 'Submitted', caption: `${upperFirst(formatDayAndTime(submittedAt))} · waiting for a reviewer` },
    IN_REVIEW_LATER,
    APPROVED_LATER,
  ]
}

export const SUBMITTED_NEXT_STEPS = [
  'A compliance analyst picks up your application, usually within a working day.',
  'They check your details and documents. If they need anything, we’ll email you and list it here.',
  'Once approved, your accounts and IBANs are issued and banking unlocks.',
]

export function draftNextSteps(application: Application) {
  const left = APPLICATION_SECTIONS - sectionsComplete(application)

  return [
    `Finish the remaining ${plural(left, 'section')}. Your progress is saved as you go.`,
    'Submit your application. We usually review it within 2 working days.',
    'Once approved, your accounts and IBANs are issued and banking unlocks.',
  ]
}

/** Once it's with compliance, every section can only be looked at. */
export const VIEW_ACTION = { label: 'View', primary: false }

/** What each section's button says, and whether it's the one to press next. */
export const SECTION_ACTION: Record<SectionStatus, { label: string; primary: boolean }> = {
  Complete: { label: 'Review', primary: false },
  'In progress': { label: 'Continue', primary: true },
  'Action required': { label: 'Fix this', primary: true },
  'Not started': { label: 'Start', primary: false },
}
