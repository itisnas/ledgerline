import { APPLICATION_SECTIONS, type Application } from '@/contract'

/** Still with the client or compliance: not yet approved or rejected. */
export type OpenStatus = 'Draft' | 'Submitted' | 'In review' | 'More information needed'
export type OpenApplication = Application & { status: OpenStatus }

export const sectionsComplete = (application: Application) =>
  application.sections.filter((section) => section.status === 'Complete').length

/** Sections complete as a whole percentage, as the overview's ring and the dashboard show it. */
export const sectionsPercent = (complete: number) => Math.round((complete / APPLICATION_SECTIONS) * 100)

export function isOpen(application: Application): application is OpenApplication {
  return application.status !== 'Approved' && application.status !== 'Rejected'
}
