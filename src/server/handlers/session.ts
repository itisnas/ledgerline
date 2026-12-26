import { endpoints } from '@/contract'
import { healthReport } from '../health'
import { route } from '../http'
import { latency } from '../latency'
import { withUser } from '../guards'

export const sessionHandlers = [
  route(endpoints.me, async () => {
    await latency('critical')

    return withUser((user) => user)
  }),

  route(endpoints.health, async () => {
    await latency('critical')

    return healthReport()
  }),
]
