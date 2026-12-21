import { endpoints } from '@/api/contract'
import { latency, routeWithBody } from '../http'

// The demo sends no email, and the answer never depends on the address.
export const forgotPasswordHandlers = [
  routeWithBody(endpoints.sendResetLink, async () => {
    await latency('critical')
    return {}
  }),
]
