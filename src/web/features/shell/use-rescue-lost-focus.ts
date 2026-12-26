import { useRouter, type RouterEvents } from '@tanstack/react-router'
import { useEffect } from 'react'

/**
 * Moves focus to the new page's content when the control that had it went with the old page, as Tab and a screen
 * reader would otherwise start again from the top. Focus that still has a home stays there: on a sidebar link, or
 * where the page itself put it.
 */
export function useRescueLostFocus() {
  const router = useRouter()

  useEffect(() => {
    // Kept from the start of a move: Back while a slow page loads ends on the path it began on, its controls replaced.
    let leftPage = false

    const noteMove = ({ fromLocation, pathChanged }: RouterEvents['onRendered' | 'onBeforeNavigate']) => {
      // A first load has lost nothing, and its first Tab stop is the skip link.
      if (fromLocation && pathChanged) leftPage = true
    }

    const stopWatchingMoves = router.subscribe('onBeforeNavigate', noteMove)

    const stopWatchingPages = router.subscribe('onRendered', (move) => {
      // Noted again here, as a move that began before this was listening is only seen as it ends.
      noteMove(move)
      if (!leftPage) return
      leftPage = false
      if (document.activeElement !== document.body) return

      // The router restores the scroll position itself.
      document.getElementById('content')?.focus({ preventScroll: true })
    })

    return () => {
      stopWatchingMoves()
      stopWatchingPages()
    }
  }, [router])
}
