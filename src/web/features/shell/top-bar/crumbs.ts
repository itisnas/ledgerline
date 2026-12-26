import { linkOptions } from '@tanstack/react-router'
import type { Crumb } from '../route-meta'
import type { ShellEntity } from '../static-shell'
import type { Trail } from '../nav-items'

function rootCrumb(entity: ShellEntity | undefined, trail?: Trail): Crumb {
  if (entity)
    return { label: entity.name, link: linkOptions({ to: '/entities/$entityId', params: { entityId: entity.id } }) }
  if (trail === 'applications') return { label: 'Applications', link: linkOptions({ to: '/applications' }) }

  return { label: 'All entities', link: linkOptions({ to: '/' }) }
}

/** The tab's part of the breadcrumb: the page, then where it sits ("Vendors", "Acme Corp"), or the first crumb alone. */
export function tabTitlePartsOf(crumbs: Crumb[]): string[] {
  const root = crumbs.at(0)
  const page = crumbs.at(-1)
  if (!root || !page) return []
  if (root === page) return [root.label]

  return [page.label, root.label]
}

/**
 * "Compliance", then the page it sits under if any, then the console page: the canvas's "Compliance / Overview" or
 * "Compliance / Applications / Kappa Logistics".
 */
export function consoleBreadcrumb(title: string | undefined, parent?: Crumb): Crumb[] {
  const root = { label: 'Compliance', link: linkOptions({ to: '/compliance' }) }
  if (!title) return [root]

  return parent ? [root, parent, { label: title }] : [root, { label: title }]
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
