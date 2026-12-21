import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import type { DemoHealth, Health, Me } from './types'

export const sessionKeys = {
  me: ['me'] as const,
  health: ['health'] as const,
}

export const meQuery = () => queryOptions({ queryKey: sessionKeys.me, queryFn: ({ signal }) => apiClient.get<Me>('/me', { signal }) })

export const healthQuery = () =>
  queryOptions({ queryKey: sessionKeys.health, queryFn: ({ signal }) => apiClient.get<Health>('/health', { signal }) })

export const demoHealthQuery = () =>
  queryOptions({ queryKey: ['__demo', 'health'] as const, queryFn: () => apiClient.get<DemoHealth>('/__demo/health') })
