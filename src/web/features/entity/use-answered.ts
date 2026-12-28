import { hashKey, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useDeferredValue } from 'react'

/**
 * What a paged table can answer now: what is `asked`, once its answer (under `queryKey`) is here, and until then the last
 * thing it had the answer to, while `loading`.
 */
export function useAnswered<Asked>(asked: Asked, queryKey: QueryKey) {
  const queryClient = useQueryClient()
  const last = useDeferredValue(asked)
  if (queryClient.getQueryData(queryKey) !== undefined) return { answered: asked, loading: false }

  return { answered: last, loading: hashKey([asked]) !== hashKey([last]) }
}
