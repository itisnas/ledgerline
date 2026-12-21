import { endpoints, type Application } from '@/api/contract'
import { read } from '../db'
import { latency, route } from '../http'
import type { StoredApplication } from '../seed-applications'
import { currentUser, signedOut } from './session'

function withoutOwner({ userId: _owner, ...application }: StoredApplication): Application {
  return application
}

export function applicationsOf(userId: string) {
  return read().applications.filter((application) => application.userId === userId)
}

export const applicationHandlers = [
  // The Applications page's critical data, so it answers at critical speed.
  route(endpoints.applications, async () => {
    await latency('critical')
    const user = currentUser()
    if (!user) return signedOut()
    return applicationsOf(user.id).map(withoutOwner)
  }),
]
