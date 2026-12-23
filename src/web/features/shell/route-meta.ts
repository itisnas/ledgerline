import { useMatches, type StaticDataRouteOption } from '@tanstack/react-router'
import type { LinkOptions } from '@tanstack/react-router'
import { Entity } from '@/contract'
import type { ShellEntity } from './static-shell'

/** One step of the breadcrumb: a link, except the page you're on. */
export type Crumb = { label: string; link?: LinkOptions }

/**
 * What a loader may say about its page: its title, the page it sits under (a section under its application), and the
 * entity a global page belongs to, whose level of the shell it shows.
 */
export type PageMeta = { title: string; parent?: Crumb; entity?: ShellEntity }

type RouteMeta = StaticDataRouteOption & { parent?: Crumb; entity?: ShellEntity }

function isCrumb(value: unknown): value is Crumb {
  return typeof value === 'object' && value !== null && 'label' in value && typeof value.label === 'string'
}

const shellEntityOf = (value: unknown): ShellEntity | undefined =>
  Entity.pick({ id: true, name: true, role: true }).safeParse(value).data

/** A loader that returns a PageMeta names its own page. */
function pageMetaOf(data: unknown): PageMeta | undefined {
  if (typeof data !== 'object' || data === null || !('title' in data) || typeof data.title !== 'string')
    return undefined

  const parent = 'parent' in data ? data.parent : undefined
  const entity = 'entity' in data ? data.entity : undefined

  return { title: data.title, parent: isCrumb(parent) ? parent : undefined, entity: shellEntityOf(entity) }
}

/** The deepest matched route's staticData, titled by its loader when the loader names the page (an entity, say). */
export function useRouteMeta(): RouteMeta {
  const match = [...useMatches()].reverse().find((m) => m.staticData.title)
  if (!match) return {}

  const meta = pageMetaOf(match.loaderData)

  return {
    ...match.staticData,
    title: meta?.title ?? match.staticData.title,
    parent: meta?.parent,
    entity: meta?.entity,
  }
}
