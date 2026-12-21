import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import type { Health, Me } from './types'

export const sessionKeys = {
  me: ['me'] as const,
  health: ['health'] as const,
}

export const meQuery = () => queryOptions({ queryKey: sessionKeys.me, queryFn: ({ signal }) => apiClient.get<Me>('/me', { signal }) })

export const healthQuery = () =>
  queryOptions({ queryKey: sessionKeys.health, queryFn: ({ signal }) => apiClient.get<Health>('/health', { signal }) })
