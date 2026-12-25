import { useEffect, useState } from 'react'

/**
 * Reads out each new tab title, as moving between pages loads none and a screen reader would hear nothing. Focus
 * stays where it was, so a page that moves focus itself (a form, a dialog) keeps doing so.
 */
export function PageAnnouncer() {
  const [title, setTitle] = useState('')

  useEffect(() => {
    const observer = new MutationObserver(() => setTitle(document.title))
    observer.observe(document.head, { childList: true, subtree: true })

    return () => observer.disconnect()
  }, [])

  return (
    <p role="status" className="sr-only">
      {title}
    </p>
  )
}
