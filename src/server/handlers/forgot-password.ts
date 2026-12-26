import { endpoints } from '@/contract'
import { routeWithBody } from '../http'
import { latency } from '../latency'

// The demo sends no email, and the answer never depends on the address.
export const forgotPasswordHandlers = [
  routeWithBody(endpoints.sendResetLink, async () => {
    await latency('critical')

    return {}
  }),
]
