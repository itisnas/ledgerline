import { useMatches } from '@tanstack/react-router'

/** The deepest matched route's staticData: its page title and the slice that builds it. */
export function useRouteMeta() {
  const matches = useMatches()
  return [...matches].reverse().find((m) => m.staticData.title)?.staticData ?? {}
}
