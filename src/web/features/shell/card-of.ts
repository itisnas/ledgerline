import type { Entity } from '@/contract'
import { isApplication } from '@/domain/onboarding/applications'
import { plural } from '@/web/lib/format'
import type { Card } from './sidebar/entity-card'
import type { ShellEntity } from './static-shell'

/** "14 entities", or "1 application" while none is live yet (first-time board). */
function entitiesCaption(entities: Entity[]) {
  const count = entities.length
  if (entities.every(isApplication)) return plural(count, 'application')

  return `${count} ${count === 1 ? 'entity' : 'entities'}`
}

/**
 * The entity card from what's known: the entity's name and role, nothing while only its id is, or across all of them,
 * how many.
 */
export function cardOf(
  entity: ShellEntity | undefined,
  entityId: string | undefined,
  entities: Entity[] | undefined,
): Card | undefined {
  if (entity) return { name: entity.name, caption: entity.role }
  if (entityId) return undefined

  // Blank until the list loads; the caption line keeps its height either way.
  return { name: 'All entities', caption: entities ? entitiesCaption(entities) : '' }
}
