import { endpoints } from '@/api/contract'
import { read } from '../db'
import { latency, route } from '../http'
import { currentUser, signedOut } from './session'

export const entityHandlers = [
  route(endpoints.entities, async () => {
    await latency()
    if (!currentUser()) return signedOut()
    return read().entities
  }),
]
