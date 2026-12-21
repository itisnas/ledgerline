import { linkOptions, type LinkOptions } from '@tanstack/react-router'
import type { ShellEntity } from '@/lib/static-shell'

export type Crumb = { label: string; link?: LinkOptions }

/** "All entities" or "Acme Corp", then the page title. Dashboards stop at the first crumb. */
export function breadcrumbFor(entity: ShellEntity | undefined, title: string | undefined): Crumb[] {
  const root: Crumb = entity
    ? { label: entity.name, link: linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } }) }
    : { label: 'All entities', link: linkOptions({ to: '/' }) }
  if (!title || title === 'Dashboard') return [root]
  return [root, { label: title }]
}
