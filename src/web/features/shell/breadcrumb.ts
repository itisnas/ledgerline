import { linkOptions } from '@tanstack/react-router'
import type { Crumb } from './route-meta'
import type { ShellEntity } from './static-shell'
import type { Trail } from './nav-items'

function rootCrumb(entity: ShellEntity | undefined, trail?: Trail): Crumb {
  if (entity) return { label: entity.name, link: linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } }) }
  if (trail === 'applications') return { label: 'Applications', link: linkOptions({ to: '/applications' }) }

  return { label: 'All entities', link: linkOptions({ to: '/' }) }
}

/** "Compliance", then the console page: the canvas's "Compliance / Overview". */
export function consoleBreadcrumb(title: string | undefined): Crumb[] {
  const root = { label: 'Compliance', link: linkOptions({ to: '/compliance' }) }

  return title ? [root, { label: title }] : [root]
}

/**
 * "Acme Corp", "Applications" or "All entities", then the page it sits under if any, then the page title. Dashboards
 * stop at the first crumb.
 */
export function breadcrumbFor(
  entity: ShellEntity | undefined,
  title: string | undefined,
  trail?: Trail,
  parent?: Crumb,
): Crumb[] {
  const root = rootCrumb(entity, trail)
  if (!title || title === 'Dashboard') return [root]

  return parent ? [root, parent, { label: title }] : [root, { label: title }]
}
