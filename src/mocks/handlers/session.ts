import { endpoints, type Me } from '@/api/contract'
import { read } from '../db'
import { healthReport } from '../health'
import { latency, route } from '../http'
import { problem } from '../responses'

export function currentUser(): Me | undefined {
  const db = read()
  return db.users.find((u) => u.id === db.sessionUserId)
}

export const signedOut = () => problem(401, 'You’re signed out', { detail: 'Sign in to continue.' })

export const sessionHandlers = [
  route(endpoints.me, async () => {
    await latency('critical')
    return currentUser() ?? signedOut()
  }),

  route(endpoints.health, async () => {
    await latency('critical')
    return healthReport()
  }),
]
