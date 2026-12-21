import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { endpoints, type Application } from './contract'

export function applicationsQuery() {
  return queryOptions({
    queryKey: ['applications'],
    queryFn: ({ signal }) => apiClient.get(endpoints.applications, signal),
  })
}

/** Still with the client or compliance: not yet approved or rejected. */
export type OpenStatus = 'Draft' | 'Submitted' | 'In review' | 'More information needed'
export type OpenApplication = Application & { status: OpenStatus }

export const sectionsComplete = (application: Application) =>
  application.sections.filter((section) => section.status === 'Complete').length

export function isOpen(application: Application): application is OpenApplication {
  return application.status !== 'Approved' && application.status !== 'Rejected'
}
