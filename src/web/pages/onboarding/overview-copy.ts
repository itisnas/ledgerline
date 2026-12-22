import { APPLICATION_SECTIONS, type Application, type SectionStatus } from '@/contract'
import { sectionsComplete } from '@/domain/applications'
import { formatDate, plural } from '@/web/lib/format'

const LEGEND_ORDER: SectionStatus[] = ['Complete', 'In progress', 'Action required', 'Not started']

/** "3 complete · 2 in progress · 2 not started": each status that has sections, in the board's order. */
export function legendOf(application: Application) {
  return LEGEND_ORDER.map((status) => [status, application.sections.filter((section) => section.status === status).length] as const)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${count} ${status.toLowerCase()}`)
    .join(' · ')
}

export type Stage = { label: string; caption: string }

/** A Draft's four stages; the first is where it is (canvas OnbOverview, Draft). */
export function draftStages(application: Application): Stage[] {
  return [
    { label: 'Draft', caption: `Started ${formatDate(application.startedAt)}` },
    { label: 'Submitted', caption: `When all ${APPLICATION_SECTIONS} sections are done` },
    { label: 'In review', caption: 'Usually 2 working days' },
    { label: 'Approved', caption: 'Accounts and IBANs issued' },
  ]
}

export function draftNextSteps(application: Application) {
  const left = APPLICATION_SECTIONS - sectionsComplete(application)

  return [
    `Finish the remaining ${plural(left, 'section')}. Your progress is saved as you go.`,
    'Submit your application. We usually review it within 2 working days.',
    'Once approved, your accounts and IBANs are issued and banking unlocks.',
  ]
}

/** What each section's button says, and whether it's the one to press next. */
export const SECTION_ACTION: Record<SectionStatus, { label: string; primary: boolean }> = {
  Complete: { label: 'Review', primary: false },
  'In progress': { label: 'Continue', primary: true },
  'Action required': { label: 'Fix this', primary: true },
  'Not started': { label: 'Start', primary: false },
}
