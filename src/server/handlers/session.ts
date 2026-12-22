import { endpoints } from '@/contract'
import { healthReport } from '../health'
import { latency, route } from '../http'
import { signedOut } from '../guards'
import { currentUser } from '../store/users'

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
