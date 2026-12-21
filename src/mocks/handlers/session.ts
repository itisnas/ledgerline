import { HttpResponse, http } from 'msw'
import type { Me } from '@/api/types'
import { read } from '../db'
import { healthReport } from '../health'
import { api, latency } from '../http'
import { problem } from '../responses'

function currentUser(): Me | undefined {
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
    return HttpResponse.json(healthReport())
  }),
]
