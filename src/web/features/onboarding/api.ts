import { keepPreviousData, queryOptions, useQueryClient } from '@tanstack/react-query'
import { COMPANY_SEARCH_MIN, endpoints, type Application } from '@/contract'
import { apiClient } from '@/web/api/client'
import { queryKeys } from '@/web/api/query-keys'

export function applicationsQuery() {
  return queryOptions({
    queryKey: queryKeys.applications.all,
    queryFn: ({ signal }) => apiClient.get(endpoints.applications, signal),
  })
}

export function applicationQuery(id: string) {
  return queryOptions({
    queryKey: queryKeys.applications.one(id),
    queryFn: ({ signal }) => apiClient.get(endpoints.application, signal, { id }),
  })
}

/** Companies House matches for what's typed. Shorter than the minimum, it doesn't ask. */
export function companySearchQuery(typed: string) {
  const q = typed.trim()

  return queryOptions({
    queryKey: queryKeys.companiesHouse(q),
    queryFn: ({ signal }) => apiClient.get(endpoints.searchCompaniesHouse, signal, { q }),
    enabled: q.length >= COMPANY_SEARCH_MIN,
    // The last results stay up while the next ones load, so the list doesn't flicker as you type.
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}

/** After a start or a save: the application as the server has it, and the lists that show it (Applications, entities) fetched again. */
export function useStoreSavedApplication() {
  const queryClient = useQueryClient()

  return (application: Application) => {
    queryClient.setQueryData(applicationQuery(application.id).queryKey, application)
    void queryClient.invalidateQueries({ queryKey: queryKeys.applications.all, exact: true })
    void queryClient.invalidateQueries({ queryKey: queryKeys.entities.all })
  }
}
