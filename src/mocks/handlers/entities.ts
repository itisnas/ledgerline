import { endpoints, type Entity, type Me } from '@/api/contract'
import { read, type StoredEntity } from '../db'
import { latency, route } from '../http'
import { currentUser, signedOut } from './session'

function withoutOwner({ userId: _owner, ...entity }: StoredEntity): Entity {
  return entity
}

/** The entities this user can see, in the dashboard's order. */
export function entitiesOf(user: Me) {
  return read().entities.filter((entity) => entity.userId === user.id)
}

export const entityHandlers = [
  route(endpoints.entities, async () => {
    await latency()
    const user = currentUser()
    if (!user) return signedOut()
    return entitiesOf(user).map(withoutOwner)
  }),
]
