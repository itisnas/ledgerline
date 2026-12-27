import { useSuspenseQuery } from '@tanstack/react-query'
import { createContext, use, type ReactNode } from 'react'
import type { Entity } from '@/contract'
import { access, type Access, type Permission } from '@/domain/banking/access'
import { entitiesQuery } from '@/web/api/entities'
import { ReadOnly } from './read-only'
import { Refusal } from './refusal'

const OpenEntity = createContext<Entity | undefined>(undefined)

/** Answers every Can below it for this entity, as the latest entities say (a Demo controls role too). */
export function EntityAccess({ entityId, children }: { entityId: string; children: ReactNode }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)

  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  return <OpenEntity value={entity}>{children}</OpenEntity>
}

/**
 * The same for a page's loading view, from the entity as the cache has it: read, never watched, as a watcher's unmount
 * would end the retries of the request the loader waits on. With none known yet, nothing below may ask.
 */
export function CachedEntityAccess({ entity, children }: { entity?: Entity; children: ReactNode }) {
  return <OpenEntity value={entity}>{children}</OpenEntity>
}

/** Whether the open entity's user may. */
function useAccess(permission: Permission): Access {
  const entity = use(OpenEntity)

  if (!entity) throw new Error('useAccess needs a known entity above it')

  return access(entity, permission)
}

/**
 * Disables what's inside, saying why, for a reason other than the role: it isn't built yet, or has nothing to act on. A
 * reason from above wins, so a role that can't sees why it can't.
 */
export function Refused({ reason, children }: { reason: string; children: ReactNode }) {
  const outer = use(Refusal)

  return <Refusal value={outer ?? reason}>{children}</Refusal>
}

/** What a refusal looks like: actions disabled with their reason, a form read-only, or nothing at all. */
type Otherwise = 'disable' | 'read' | 'hide'

interface CanProps {
  do: Permission
  otherwise?: Otherwise
  children: ReactNode
}

/**
 * Shows what's inside as the permission allows (spec: roles and permissions). An inactive entity hides its actions
 * but shows a form read-only, as it does its history.
 */
export function Can({ do: permission, otherwise = 'disable', children }: CanProps) {
  const answer = useAccess(permission)

  if (answer.kind === 'allowed') return children
  if (otherwise === 'read') {
    // Read-only rather than disabled: fields stay readable and focusable, and our buttons say why.
    return (
      <Refused reason={answer.reason}>
        <ReadOnly value>{children}</ReadOnly>
      </Refused>
    )
  }
  if (answer.kind === 'hidden' || otherwise === 'hide') return null

  return <Refused reason={answer.reason}>{children}</Refused>
}
