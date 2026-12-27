import { vi } from 'vitest'
import { endpoints, ID_CHECK_SECONDS } from '@/contract'
import { MU } from '@/server/seeds/entity-ids'
import { apiClient } from '@/web/api/client'

/**
 * Andrew's own identity check for Mu Trading, submitted with his passport and failed. Needs Andrew signed in, and
 * moves the clock past the check.
 */
export async function failAndrewsIdCheck() {
  const params = { params: { id: MU } }

  await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
  await apiClient.send(
    endpoints.saveIdentity,
    { document: 'Passport', front: { name: 'passport.jpg', size: 2048 }, selfieAt: '2026-12-15T09:59:00Z' },
    params,
  )
  await apiClient.send(endpoints.submitIdentity, undefined, params)

  vi.setSystemTime(Date.now() + ID_CHECK_SECONDS * 1000)
}
