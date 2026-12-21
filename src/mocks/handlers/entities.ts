import { HttpResponse, http } from 'msw'
import { read } from '../db'
import { api, latency } from '../http'
import { currentUser, signedOut } from './session'

export const entityHandlers = [
  http.get(api('/entities'), async () => {
    await latency()
    if (!currentUser()) return signedOut()
    return HttpResponse.json(read().entities)
  }),
]
