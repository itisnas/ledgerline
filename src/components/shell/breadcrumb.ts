import { linkOptions, type LinkOptions } from '@tanstack/react-router'
import type { ShellEntity } from '@/lib/static-shell'
import type { Trail } from './nav-items'

export type Crumb = { label: string; link?: LinkOptions }

/** "Acme Corp", "Applications" or "All entities", then the page title. Dashboards stop at the first crumb. */
export function breadcrumbFor(entity: ShellEntity | undefined, title: string | undefined, trail?: Trail): Crumb[] {
  const root = rootCrumb(entity, trail)
  if (!title || title === 'Dashboard') return [root]
  return [root, { label: title }]
}

function rootCrumb(entity: ShellEntity | undefined, trail?: Trail): Crumb {
  if (entity) return { label: entity.name, link: linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } }) }
  if (trail === 'applications') return { label: 'Applications', link: linkOptions({ to: '/applications' }) }
  return { label: 'All entities', link: linkOptions({ to: '/' }) }
}
