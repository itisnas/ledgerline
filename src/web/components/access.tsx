import { useSuspenseQuery } from '@tanstack/react-query'
import { createContext, use, type ReactNode } from 'react'
import type { Entity } from '@/contract'
import { access, type Access, type Permission } from '@/domain/banking/access'
import { entitiesQuery } from '@/web/api/entities'
import { ReadOnly } from './read-only'

const OpenEntity = createContext<Entity | undefined>(undefined)

/** Why the closest Can or Refused said no. Our Button and ButtonLink read it and disable themselves. */
const Refusal = createContext<string | undefined>(undefined)

/** Answers every Can and useAccess below it for this entity, as the latest entities say (a Demo controls role too). */
export function EntityAccess({ entityId, children }: { entityId: string; children: ReactNode }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)

  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  return <OpenEntity value={entity}>{children}</OpenEntity>
}

/** Whether the open entity's user may; for what Can's own controls don't cover. */
export function useAccess(permission: Permission): Access {
  const entity = use(OpenEntity)

  if (!entity) throw new Error('useAccess needs an EntityAccess above it')

  return access(entity, permission)
}

export const useRefusal = () => use(Refusal)

/**
 * Disables what's inside, saying why: for what the role may do but isn't built yet. A reason from above wins, so a
 * role that can't sees why it can't.
 */
export function Refused({ reason, children }: { reason: string; children: ReactNode }) {
  const outer = use(Refusal)

  return <Refusal value={outer ?? reason}>{children}</Refusal>
}

/** What a refusal looks like: actions disabled with their reason, a form read-only, or nothing at all. */
type Otherwise = 'disable' | 'read' | 'hide'

type CanProps = { do: Permission; otherwise?: Otherwise; children: ReactNode }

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
