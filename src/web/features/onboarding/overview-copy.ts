import { SECTION_STATUS, APPLICATION_SECTIONS, type Application, type SectionStatus } from '@/contract'
import { openRequests, sectionsComplete, sectionsLeft } from '@/domain/onboarding/applications'
import { workingDaysSince } from '@/domain/compliance/working-days'
import { formatDate, formatDayAndTime, plural, upperFirst } from '@/web/lib/format'
import { STATUS_LABEL } from '@/web/lib/status'
import { required } from './required'

const LEGEND_ORDER: SectionStatus[] = [
  SECTION_STATUS.complete,
  SECTION_STATUS.in_progress,
  SECTION_STATUS.action_required,
  SECTION_STATUS.not_started,
]

/** "3 complete · 2 in progress · 2 not started": each status that has sections, in the board's order. */
export function legendOf(application: Application) {
  return LEGEND_ORDER.map(
    (status) => [status, application.sections.filter((section) => section.status === status).length] as const,
  )
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${count} ${STATUS_LABEL[status].toLowerCase()}`)
    .join(' · ')
}

/** Where a stage is: passed, current, current but waiting on the client, still ahead, or where it ended. */
export type StageState = 'done' | 'current' | 'waiting' | 'later' | 'rejected'
export type Stage = { label: string; caption: string; state: StageState }

/** The working day of its review it's on: the day it started is day 1. */
export const reviewDay = (application: Application) =>
  workingDaysSince(required(application.reviewStartedAt, 'review date')) + 1

const finished = (application: Application): Stage => ({
  label: 'Draft',
  caption: `Finished ${formatDate(required(application.sectionsFinishedAt, 'finish date'))}`,
  state: 'done',
})
const submittedOn = (application: Application): Stage => ({
  label: 'Submitted',
  caption: `On ${formatDate(required(application.submittedAt, 'submit date'))}`,
  state: 'done',
})
const IN_REVIEW_LATER: Stage = { label: 'In review', caption: 'Usually 2 working days', state: 'later' }
const APPROVED_LATER: Stage = { label: 'Approved', caption: 'Accounts and IBANs issued', state: 'later' }

/** A Draft's four stages; the first is where it is (canvas OnbOverview, Draft). */
export function draftStages(application: Application): Stage[] {
  return [
    { label: 'Draft', caption: `Started ${formatDate(application.startedAt)}`, state: 'current' },
    { label: 'Submitted', caption: `When all ${APPLICATION_SECTIONS} sections are done`, state: 'later' },
    IN_REVIEW_LATER,
    APPROVED_LATER,
  ]
}

/** Waiting for a reviewer (canvas OnbSubmitted). */
export function submittedStages(application: Application): Stage[] {
  const submittedAt = formatDayAndTime(required(application.submittedAt, 'submit date'))

  return [
    finished(application),
    { label: 'Submitted', caption: `${upperFirst(submittedAt)} · waiting for a reviewer`, state: 'current' },
    IN_REVIEW_LATER,
    APPROVED_LATER,
  ]
}

/** With a reviewer, on day N of it (canvas OnbReview). */
export function reviewStages(application: Application): Stage[] {
  const since = formatDate(required(application.reviewStartedAt, 'review date'))

  return [
    finished(application),
    submittedOn(application),
    { label: 'In review', caption: `Since ${since} · day ${reviewDay(application)}`, state: 'current' },
    APPROVED_LATER,
  ]
}

/** The review paused on the client's answers (canvas OnbMoreInfo). */
export function sentBackStages(application: Application): Stage[] {
  const open = openRequests(application).length
  const caption = open > 0 ? `Waiting on ${plural(open, 'item')} from you` : 'Ready for you to resubmit'

  return [
    finished(application),
    submittedOn(application),
    { label: 'In review', caption, state: 'waiting' },
    { label: 'Approved', caption: 'After you resubmit', state: 'later' },
  ]
}

/** Every stage passed, ending in the decision (canvas OnbRejected). */
export function rejectedStages(application: Application): Stage[] {
  return [
    { label: 'Draft', caption: formatDate(required(application.sectionsFinishedAt, 'finish date')), state: 'done' },
    { label: 'Submitted', caption: formatDate(required(application.submittedAt, 'submit date')), state: 'done' },
    { label: 'In review', caption: formatDate(required(application.reviewStartedAt, 'review date')), state: 'done' },
    {
      label: 'Rejected',
      caption: `Rejected ${formatDate(required(application.decidedAt, 'decision date'))}`,
      state: 'rejected',
    },
  ]
}

export const SUBMITTED_NEXT_STEPS = [
  'A compliance analyst picks up your application, usually within a working day.',
  'They check your details and documents. If they need anything, we’ll email you and list it here.',
  'Once approved, your accounts and IBANs are issued and banking unlocks.',
]

export const reviewNextSteps = (application: Application) => [
  `${required(application.reviewer, 'reviewer')} from compliance is checking your details and documents.`,
  'If we need anything else, we’ll email you and list it here.',
  'Once approved, your accounts and IBANs are issued and banking unlocks.',
]

/** The first thing to do: answer what's still open, then resubmit. */
function answerFirst(application: Application) {
  const open = openRequests(application).length
  if (open === 0) return 'Every request is answered.'

  return `Resolve ${plural(open, 'request')} from compliance. Each one links to its section.`
}

export const sentBackNextSteps = (application: Application) => [
  answerFirst(application),
  'Resubmit. Your application goes straight back to the same reviewer.',
  'We’ll email you once the review is finished.',
]

/** Why Submit can't be pressed yet, while any section isn't complete. */
export const COMPLETE_ALL_SECTIONS = 'Complete all sections to submit'
const COMPLETE_ALL_SECTIONS_TO_RESUBMIT = 'Complete all sections to resubmit'

/** Why a sent-back application can't be resubmitted yet, if it can't. */
export function resubmitReason(application: Application) {
  const open = openRequests(application).length
  if (open > 0) return `Resolve ${plural(open, 'request')} to resubmit`
  if (sectionsLeft(application).length > 0) return COMPLETE_ALL_SECTIONS_TO_RESUBMIT

  return undefined
}

export const REJECTED_NEXT_STEPS = [
  'Your application is closed and can’t be edited.',
  'We keep your records for 5 years, as the law requires.',
  'Talk to your onboarding team if you have questions about this decision.',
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
  complete: { label: 'Review', primary: false },
  in_progress: { label: 'Continue', primary: true },
  action_required: { label: 'Fix this', primary: true },
  not_started: { label: 'Start', primary: false },
}
