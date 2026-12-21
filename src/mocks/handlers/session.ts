import { HttpResponse, http } from 'msw'
import type { Health, Me } from '@/api/types'
import { read } from '../db'
import { api, latency, problem } from '../http'

export function currentUser(): Me | undefined {
  const db = read()
  return db.users.find((u) => u.id === db.sessionUserId)
}

export const sessionHandlers = [
  http.get(api('/me'), async () => {
    await latency('critical')
    const me = currentUser()
    if (!me) return problem(401, 'You’re signed out', { detail: 'Sign in to continue.' })
    return HttpResponse.json(me)
  }),

  http.get(api('/health'), async () => {
    await latency('critical')
    // ponytail: always healthy; health modes arrive in slice 0.6.
    return HttpResponse.json({
      status: 'ok',
      services: { payments: 'ok', fx: 'ok', onboarding: 'ok' },
      checkedAt: new Date().toISOString(),
    } satisfies Health)
  }),
]
