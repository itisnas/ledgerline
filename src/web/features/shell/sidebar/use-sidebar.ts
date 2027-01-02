import { useSyncExternalStore } from 'react'
import { useToggle } from '@/web/lib/use-toggle'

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

/** Full beside the page, collapsed to the floating rail, or (below 1024px) a sheet the top bar opens. */
type SidebarMode = 'full' | 'rail' | 'sheet'

export type SidebarState = {
  mode: SidebarMode
  /** What the top bar's toggle reports: the full sidebar, or the open sheet. */
  expanded: boolean
  toggle: () => void
  /** Follows the sheet, which closes itself on Escape or a click outside. */
  setSheet: (open: boolean) => void
}

/**
 * How the sidebar shows, and the top bar's toggle for it. On a large screen the toggle collapses it to the
 * rail, and the choice is remembered; below 1024px it opens and closes the sheet.
 */
export function useSidebar(): SidebarState {
  const [collapsed, collapse] = useToggle(localStorage.getItem(RAIL_KEY) === 'rail')
  const [sheetOpen, sheet] = useToggle()
  const isNarrow = useIsNarrow()

  if (isNarrow) return { mode: 'sheet', expanded: sheetOpen, toggle: sheet.toggle, setSheet: sheet.set }

  const toggle = () => {
    localStorage.setItem(RAIL_KEY, collapsed ? 'full' : 'rail')
    collapse.toggle()
  }

  return { mode: collapsed ? 'rail' : 'full', expanded: !collapsed, toggle, setSheet: sheet.set }
}
