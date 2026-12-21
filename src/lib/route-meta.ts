import { useMatches, type StaticDataRouteOption } from '@tanstack/react-router'

/** The deepest matched route's staticData, titled by its loader when the loader names the page (an entity, say). */
export function useRouteMeta(): StaticDataRouteOption {
  const match = [...useMatches()].reverse().find((m) => m.staticData.title)
  if (!match) return {}
  return { ...match.staticData, title: titleFromLoader(match.loaderData) ?? match.staticData.title }
}

/** A loader that returns `{ title }` names its own page. */
function titleFromLoader(data: unknown) {
  if (typeof data !== 'object' || data === null || !('title' in data)) return undefined
  return typeof data.title === 'string' ? data.title : undefined
}
