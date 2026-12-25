import { useEffect } from 'react'

/** The browser tab's title: the page, then where it sits, then the app. Nothing given leaves it as it is. */
export function useTabTitle(parts: string[] | undefined) {
  const title = parts && [...parts, 'Ledgerline'].join(' · ')

  useEffect(() => {
    if (title) document.title = title
  }, [title])
}
