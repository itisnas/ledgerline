import { vi } from 'vitest'
import { ID_CHECK_SECONDS, endpoints } from '@/contract'
import { MU } from '@/server/seeds/entity-ids'
import { seenSection } from './seen'
import { apiClient } from '@/web/api/client'

/** The signed-in user's own identity check for this application, submitted with a passport. */
export async function passportCheck(id: string) {
  const params = { params: { id } }

  await apiClient.send(
    endpoints.saveIdentity,
    { document: 'passport', front: { name: 'passport.jpg', size: 2048 }, selfieAt: '2026-12-15T09:59:00Z' },
    await seenSection(id, 'Verify your identity'),
  )
  await apiClient.send(endpoints.submitIdentity, undefined, params)
}

/**
 * Andrew's own identity check for Mu Trading, submitted and failed. Needs Andrew signed in, and moves the clock past the
 * check.
 */
export async function failAndrewsIdCheck() {
  await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
  await passportCheck(MU)

  vi.setSystemTime(Date.now() + ID_CHECK_SECONDS * 1000)
}
