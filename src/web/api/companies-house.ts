import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { COMPANY_SEARCH_MIN, endpoints } from '@/contract'

/** Companies House matches for what's typed. Shorter than the minimum, it doesn't ask. */
export function companySearchQuery(typed: string) {
  const q = typed.trim()

  return queryOptions({
    queryKey: ['companies-house', q.toLowerCase()],
    queryFn: ({ signal }) => apiClient.get(endpoints.searchCompaniesHouse, signal, { q }),
    enabled: q.length >= COMPANY_SEARCH_MIN,
    // The last results stay up while the next ones load, so the list doesn't flicker as you type.
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}
