import { useState, useSyncExternalStore } from 'react'

const RAIL_KEY = 'ledgerline-sidebar'
const NARROW = '(max-width: 1023px)'

function useIsNarrow() {
  return useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(NARROW)
      query.addEventListener('change', onChange)

      return () => query.removeEventListener('change', onChange)
    },
    () => matchMedia(NARROW).matches,
  )
}

/**
 * Whether the sidebar shows as the 72px rail. The user's choice is remembered;
 * below 1024px it is always the rail and can't be expanded.
 */
export function useSidebarRail() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(RAIL_KEY) === 'rail')
  const isNarrow = useIsNarrow()

  const toggle = () => {
    localStorage.setItem(RAIL_KEY, collapsed ? 'full' : 'rail')
    setCollapsed(!collapsed)
  }

  return { rail: collapsed || isNarrow, toggle: isNarrow ? undefined : toggle }
}
