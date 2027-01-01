import type { Entity } from '@/contract'
import { isApplication, isInPreview } from '@/domain/onboarding/applications'
import { plural } from '@/web/lib/format'
import { ROLE_LABEL } from '@/domain/banking/access'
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
  if (entity) {
    const listed = entities?.find((candidate) => candidate.id === entity.id)
    if (listed && isInPreview(listed)) return { name: entity.name, caption: 'In onboarding', preview: true }

    return { name: entity.name, caption: ROLE_LABEL[entity.role] }
  }
  if (entityId) return undefined

  // Blank until the list loads; the caption line keeps its height either way.
  return { name: 'All entities', caption: entities ? entitiesCaption(entities) : '' }
}
