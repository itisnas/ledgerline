import { linkOptions } from '@tanstack/react-router'
import type { Crumb } from '@/web/lib/route-meta'
import type { ShellEntity } from '@/web/lib/static-shell'
import type { Trail } from './nav-items'

/** "Acme Corp", "Applications" or "All entities", then the page it sits under if any, then the page title. Dashboards stop at the first crumb. */
export function breadcrumbFor(entity: ShellEntity | undefined, title: string | undefined, trail?: Trail, parent?: Crumb): Crumb[] {
  const root = rootCrumb(entity, trail)
  if (!title || title === 'Dashboard') return [root]

  return parent ? [root, parent, { label: title }] : [root, { label: title }]
}

function rootCrumb(entity: ShellEntity | undefined, trail?: Trail): Crumb {
  if (entity) return { label: entity.name, link: linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } }) }
  if (trail === 'applications') return { label: 'Applications', link: linkOptions({ to: '/applications' }) }

  return { label: 'All entities', link: linkOptions({ to: '/' }) }
}
