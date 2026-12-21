import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { APPLICATION_SECTIONS, endpoints, type Application } from './contract'

export function applicationsQuery() {
  return queryOptions({
    queryKey: ['applications'],
    queryFn: ({ signal }) => apiClient.get(endpoints.applications, signal),
  })
}

export function applicationQuery(id: string) {
  return queryOptions({
    queryKey: ['applications', id],
    queryFn: ({ signal }) => apiClient.get(endpoints.application, signal, { id }),
  })
}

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
