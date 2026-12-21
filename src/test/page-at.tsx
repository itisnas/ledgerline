import { useLocation } from '@tanstack/react-router'

/** Stands in for any page the test doesn't render, so a test can see where navigation went. */
export function PageAt() {
  return <p>Page at {useLocation().pathname}</p>
}
